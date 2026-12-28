import {functionGraph} from "../javascript-ast-kit/functions.js";

// Follow only imports resolved inside the approved project graph.
export function resolveCalculations(parsed, graph) {
  const modules=new Map(graph.modules.map(m=>[m.path,m]));
  return functionGraph(parsed.map(p=>p.sourceFile), (file,name)=>
    modules.get(file)?.imports.find(i=>i.specifier===name&&!i.external)?.resolved);
}

export function createDependencyAnalysisService() {
  function analyze(moduleGraph, sourceRecords = []) {
    const byPackage = new Map(sourceRecords.map((record) => [record.package, record]));
    const unresolved = moduleGraph.externalPackages.filter((packageName) => !byPackage.has(packageName));
    return Object.freeze({
      externalPackages: moduleGraph.externalPackages,
      resolved: Object.freeze(moduleGraph.externalPackages.filter((packageName) => byPackage.has(packageName)).map((packageName) => byPackage.get(packageName))),
      unresolved: Object.freeze(unresolved),
      missingRelativeImports: moduleGraph.missing,
      ok: unresolved.length === 0 && moduleGraph.missing.length === 0
    });
  }

  return Object.freeze({ analyze });
}

export default createDependencyAnalysisService;

import ts from "@typescript/typescript6";
import {readFile,realpath} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {contentIntegrity} from "../../../contracts.js";

// Trace only static relative edges from the installed catalog. Source matching
// locates a rewrite site, never authorizes replacing an operation's behavior.
export function installedCalculations(root) {
  const modules=new Map();
  const local=url=>url.href.startsWith(root.href+"src/")&&
    !url.href.startsWith(root.href+"src/core-domains/build/")&&
    !url.search&&!url.hash&&url.pathname.endsWith(".js");
  async function load(url){
    if(!local(url))return null;
    if(modules.has(url.href))return modules.get(url.href);
    const physical=await realpath(url).catch(()=>null);
    if(physical!==fileURLToPath(url))return null;
    const text=await readFile(url,"utf8");
    const file=ts.createSourceFile(url.href,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
    const m={file,url,path:url.href.slice(root.href.length),hash:contentIntegrity(text),
      imports:new Map(),named:new Map(),index:new Map(),links:[],stars:[],exports:new Map()};
    modules.set(url.href,m);
    for(const stmt of file.statements){
      if(!ts.isImportDeclaration(stmt)&&!ts.isExportDeclaration(stmt))continue;
      const spec=stmt.moduleSpecifier?.text;
      let to=url;
      if(spec?.startsWith("nexusengine/domains/")){
        try{to=new URL(import.meta.resolve(spec));}catch{continue;}
      }else if(spec?.startsWith("."))to=new URL(spec,url);
      else if(spec)continue;
      if(!local(to))continue;
      if(spec)m.links.push(to);
      const clause=stmt.importClause?.namedBindings??stmt.exportClause;
      if(ts.isExportDeclaration(stmt)&&!clause)m.stars.push(to);
      for(const e of clause?.elements??[])
        (ts.isExportDeclaration(stmt)?m.exports:m.imports).set(e.name.text,[to,e.propertyName?.text??e.name.text]);
      if(stmt.importClause?.name)m.imports.set(stmt.importClause.name.text,[to,"default"]);
    }
    function index(n){
      if(ts.isFunctionLike(n)&&n.body){
        const source=n.getText(file).replace(/^export\s+(?:default\s+)?/,"");
        if(!m.index.has(source))m.index.set(source,[]);
        const item={m,n};
        m.index.get(source).push(item);
        const name=n.name?.text??(ts.isVariableDeclaration(n.parent)?n.parent.name.text:undefined);
        if(name){
          if(!m.named.has(name))m.named.set(name,[]);
          m.named.get(name).push(item);
        }
      }
      ts.forEachChild(n,index);
    }
    index(file);
    return m;
  }
  async function locate(origin,source){
    const visited=new Set(),queue=[new URL(origin,root)];
    for(const url of queue){
      if(visited.has(url.href))continue;
      if(visited.size>=128)break;
      visited.add(url.href);
      const m=await load(url);
      if(!m)continue;
      const found=m.index.get(source);
      if(found?.length===1)return found[0];
      for(const link of m.links)if(!visited.has(link.href))queue.push(link);
    }
  }
  async function resolve(m,name,seen=new Set()){
    if(!m||seen.size>=32||seen.has(m.path+"#"+name))return;
    seen.add(m.path+"#"+name);
    const local=m.named.get(name);
    if(local?.length===1)return local[0];
    const edge=m.imports.get(name)??m.exports.get(name);
    if(edge)return resolve(await load(edge[0]),edge[1],seen);
    for(const url of m.stars){
      const found=await resolve(await load(url),name,seen);
      if(found)return found;
    }
  }
  async function trace(start){
    if(!start)return [];
    const queue=new Set([start]),result=[];
    for(const item of queue){
      if(result.length>=128)break;
      result.push(item);
      const {n,m}=item;
      if(!item.children){
        const ids=new Set();
        function visit(c){
          if(ts.isCallExpression(c)){
            if(ts.isIdentifier(c.expression))ids.add(c.expression.text);
            for(const a of c.arguments)if(ts.isIdentifier(a))ids.add(a.text);
          }
          ts.forEachChild(c,visit);
        }
        visit(n);
        item.children=[];
        for(const id of ids){
          if(!m.named.has(id)&&!m.imports.has(id))continue;
          const dep=await resolve(m,id);
          if(dep)item.children.push(dep);
        }
      }
      for(const child of item.children)queue.add(child);
    }
    return result;
  }
  return {locate,trace};
}
