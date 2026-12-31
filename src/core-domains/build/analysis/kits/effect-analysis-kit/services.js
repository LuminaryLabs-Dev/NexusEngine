import ts from "@typescript/typescript6";
import { isBuiltin } from 'node:module';

const GLOBAL_EFFECTS = Object.freeze({
  document: "browser:document",
  window: "browser:window",
  navigator: "browser:navigator",
  localStorage: "browser:storage",
  indexedDB: "browser:storage",
  fetch: "network:fetch",
  WebSocket: "network:websocket",
  process: "node:process",
  Buffer: "node:buffer",
  Deno: "host:deno",
  Bun: "host:bun"
});

const FORBIDDEN_CALLS = new Set(["eval", "Function"]);

function isReferenceIdentifier(node) {
  const parent = node.parent;
  if (!parent) return true;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return false;
  if (ts.isPropertyAssignment(parent) && parent.name === node) return false;
  if (ts.isVariableDeclaration(parent) && parent.name === node) return false;
  if (ts.isParameter(parent) && parent.name === node) return false;
  if (ts.isImportSpecifier(parent) || ts.isImportClause(parent) || ts.isNamespaceImport(parent)) return false;
  return true;
}

export function createEffectAnalysisService() {
  function analyze(parsed) {
    const effects = new Set();
    const unsupported = [];
    // Resolve lexical bindings before classifying ambient APIs. An authoring
    // document variable is not the browser's global document object.
    const source=parsed.sourceFile;
    const isAmbient=resolveAmbient(source);
    const sites=[];
    function capability(node,name){
      effects.add(name);
      let owner=node.parent;
      while(owner&&!ts.isFunctionLike(owner))owner=owner.parent;
      sites.push({capability:name,caller:owner?.name?.getText()??null,offset:node.getStart()});
    }
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier) && isBuiltin(node.moduleSpecifier.text)) capability(node,`node:${node.moduleSpecifier.text.replace(/^node:/,'')}`);
      if (ts.isIdentifier(node) && isReferenceIdentifier(node) && Object.hasOwn(GLOBAL_EFFECTS, node.text) && isAmbient(node)) {
        capability(node,GLOBAL_EFFECTS[node.text]);
      }
      if (ts.isCallExpression(node)) {
        if((node.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(node.expression)&&node.expression.text==='require'))&&node.arguments[0]&&ts.isStringLiteralLike(node.arguments[0])&&isBuiltin(node.arguments[0].text))capability(node,`node:${node.arguments[0].text.replace(/^node:/,'')}`);
        if (ts.isIdentifier(node.expression) && node.expression.text === 'require' && (!node.arguments[0] || !ts.isStringLiteralLike(node.arguments[0]))) unsupported.push({code:'dynamic-require-nonliteral',position:node.pos});
        if (ts.isIdentifier(node.expression) && FORBIDDEN_CALLS.has(node.expression.text) && isAmbient(node.expression)) {
          unsupported.push({ code: "ambient-code-evaluation", expression: node.expression.text, position: node.pos });
        }
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          const argument = node.arguments[0];
          if (!argument || !ts.isStringLiteralLike(argument)) {
            unsupported.push({ code: "dynamic-import-nonliteral", position: node.pos });
          }
        }
      }
      if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "Function") {
        unsupported.push({ code: "ambient-code-evaluation", expression: "Function", position: node.pos });
      }
      ts.forEachChild(node, visit);
    }

    visit(parsed.sourceFile);
    return Object.freeze({
      path: parsed.record.path,sites,
      effects: Object.freeze([...effects].sort()),
      unsupported: Object.freeze(unsupported.sort((left, right) => left.position - right.position))
    });
  }

  return Object.freeze({ analyze });
}

export default createEffectAnalysisService;

export function calculationEffects(declaration) {
  const effects = new Set();
  if (declaration.asteriskToken || declaration.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))
    effects.add("asynchronous");
  function visit(n) {
    if (ts.isAwaitExpression(n) || ts.isYieldExpression(n)) effects.add("suspension");
    if (ts.isNewExpression(n) || ts.isDeleteExpression(n) || ts.isThrowStatement(n)) effects.add("runtime");
    if (ts.isBinaryExpression(n) && n.operatorToken.kind>=ts.SyntaxKind.FirstAssignment &&
        n.operatorToken.kind<=ts.SyntaxKind.LastAssignment) effects.add("write");
    ts.forEachChild(n,visit);
  }
  visit(declaration.body);
  return [...effects].sort();
}

function resolveAmbient(source) {
    const host={getSourceFile:name=>name===source.fileName?source:undefined,getDefaultLibFileName:()=>'',writeFile:()=>{},getCurrentDirectory:()=>'',getDirectories:()=>[],fileExists:name=>name===source.fileName,readFile:()=>undefined,getCanonicalFileName:name=>name,useCaseSensitiveFileNames:()=>true,getNewLine:()=> '\n'};
    const checker=ts.createProgram([source.fileName],{allowJs:true,noLib:true,noResolve:true,types:[]},host).getTypeChecker();
    const isAmbient=node=>{
      const symbol=ts.isShorthandPropertyAssignment(node.parent)?checker.getShorthandAssignmentValueSymbol(node.parent):checker.getSymbolAtLocation(node);
      return !symbol?.declarations?.some(d=>d.getSourceFile()===source&&
        !ts.isPropertyAccessExpression(d)&&!ts.isBinaryExpression(d)&&!ts.isIdentifier(d));
    };

    return isAmbient;
}

// Only rewrite unbound references. Local names, object keys, imports and
// comments must survive lowering even when they spell a platform API.
export function lowerPlatformGlobals(text,filename,bindings,providers=[],specialize) {
  const source=ts.createSourceFile(filename,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  if(source.parseDiagnostics.length)throw Error(filename+': '+source.parseDiagnostics[0].messageText);
  const isAmbient=resolveAmbient(source);
  const uses={}, parts=[];
  const numeric=specialize?.(source,isAmbient);
  const edits=numeric?.edits??[];
  if(numeric?.folded)uses['build:precomputed']=numeric.folded;
  if(numeric?.count)uses['compute:native']=numeric.count;
  const unsupported=new Set(['WebSocket','XMLHttpRequest','RTCPeerConnection','indexedDB','WebTransport','SharedWorker']);
  let cursor=0;
  function visit(node){
    if(providers.length&&ts.isFunctionDeclaration(node)&&node.body&&
      node.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)){
      for(const provider of providers){
        const linked=provider(node.getText(source));
        if(!linked)continue;
        edits.push({start:node.body.getStart(),end:node.body.end,text:linked.body});
        uses[linked.capability]=(uses[linked.capability]??0)+1;
        return;
      }
    }
    if(ts.isIdentifier(node)&&(Object.hasOwn(bindings,node.text)||unsupported.has(node.text))&&isReferenceIdentifier(node)&&isAmbient(node)){
      const key=node.text,parent=node.parent;
      if(Object.hasOwn(bindings,key)){
        if(ts.isBindingElement(parent)||ts.isMethodDeclaration(parent)||ts.isPropertyDeclaration(parent)||
          ts.isExportSpecifier(parent)||ts.isLabeledStatement(parent))return;
        edits.push({start:node.getStart(),end:node.end,text:(ts.isShorthandPropertyAssignment(parent)?key+':':'')+'__nx.'+bindings[key]});
        uses[key]=(uses[key]??0)+1;
      } else if(unsupported.has(key)&&
        (ts.isNewExpression(parent)||ts.isCallExpression(parent)||ts.isPropertyAccessExpression(parent))){
        throw Error('Missing platform provider for '+key+' in '+filename+' at '+node.getStart());
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
  for(const edit of edits.sort((a,b)=>a.start-b.start)){
    if(edit.start<cursor)throw Error('Overlapping lowering operations in '+filename);
    parts.push(text.slice(cursor,edit.start),edit.text);
    cursor=edit.end??edit.start;
  }
  parts.push(text.slice(cursor));
  return {code:parts.join(''),uses};
}

// Use the same pinned TypeScript transforms for suspending functions as the
// source frontend. Their lexical state, switch arms and closures are then
// compiled by the normal Rust application lowering, never shipped as scripts.
export function prepareApplicationModule(text, filename, {resource, globals = {}, providers = [], uses = {}} = {}) {
  const source = ts.createSourceFile(filename,text,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS);
  const edits = [], ambient = resolveAmbient(source);
  let suspending = false;
  const words = new Set();
  function collect(n) {
    if (ts.isIdentifier(n)) words.add(n.text);
    if (ts.isFunctionLike(n) && (n.asteriskToken || n.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))) suspending=true;
    ts.forEachChild(n,collect);
  }
  collect(source);
  const imports=new Map();
  function fresh(base) {
    let key=base;
    while(words.has(key))key+='_';
    words.add(key);
    return key;
  }
  function replace(n,value){edits.push({from:n.getStart(source),to:n.end,value})}
  function reject(n,reason){
    const {line,character}=source.getLineAndCharacterOfPosition(n.getStart(source));
    throw new Error(`${filename}:${line+1}:${character+1} ${reason}`);
  }
  function port(name){
    if(!imports.has(name))imports.set(name,fresh('__nexus_'+name));
    return imports.get(name);
  }
  function visit(n){
    if(providers.length&&ts.isFunctionDeclaration(n)&&n.body&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)){
      for(const provider of providers){
        const linked=provider(n.getText(source));
        if(!linked?.operation)continue;
        replace(n.body,'{return '+port(linked.operation)+'()}');
        uses[linked.capability]=(uses[linked.capability]??0)+1;
        return;
      }
    }
    if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword){
      if(n.arguments.length!==1)reject(n,'Native imports require a single specifier');
      if(!ts.isStringLiteralLike(n.arguments[0])){
        if(!ts.isNewExpression(n.arguments[0])||n.arguments[0].expression.getText(source)!=='URL')
          reject(n,'A dynamic import must resolve within the packaged module table');
        visit(n.arguments[0]);
      }
      return;
    }
    if(ts.isPropertyAccessExpression(n)&&ts.isMetaProperty(n.expression)&&n.name.text==='url'){
      if(!resource)reject(n,'Module URL requires a packaged resource');
      replace(n,JSON.stringify(resource));return;
    }
    if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.kind===ts.SyntaxKind.SuperKeyword){
      let method=n.parent;
      while(method&&!ts.isMethodDeclaration(method))method=method.parent;
      const home=method?.parent;
      if(!home||!ts.isClassLike(home)||!home.name)reject(n,'Super requires a named class method');
      const proto=home.name.text+(method.modifiers?.some(m=>m.kind===ts.SyntaxKind.StaticKeyword)?'':'.prototype');
      const open=n.arguments.pos;
      edits.push({from:n.getStart(source),to:open,value:'Object.getPrototypeOf('+proto+').'+n.expression.name.text+'.call(this'+(n.arguments.length?',':'')});
      n.arguments.forEach(visit);return;
    }
    if(ts.isIdentifier(n)&&Object.hasOwn(globals,n.text)&&isReferenceIdentifier(n)&&ambient(n)){
      const name=globals[n.text];
      if(ts.isBindingElement(n.parent)||ts.isMethodDeclaration(n.parent)||ts.isPropertyDeclaration(n.parent)||
         ts.isExportSpecifier(n.parent)||ts.isLabeledStatement(n.parent))return;
      uses[n.text]=(uses[n.text]??0)+1;
      replace(n,(ts.isShorthandPropertyAssignment(n.parent)?n.text+':':'')+port(name));
    }
    ts.forEachChild(n,visit);
  }
  visit(source);
  let i=0, normalized='';
  for(const e of edits.sort((a,b)=>a.from-b.from)){
    if(e.from<i)throw Error('Overlapping source operations at '+filename);
    normalized+=text.slice(i,e.from)+e.value;i=e.to;
  }
  normalized+=text.slice(i);
  if(imports.size)normalized='import {'+[...imports].map(([k,v])=>k+' as '+v).join(',')+'} from "nexus:platform";\n'+normalized;
  if(!suspending)return normalized;
  const emit=transforms=>ts.transpileModule(normalized,{
    fileName:filename, compilerOptions:{allowJs:true,verbatimModuleSyntax:true,module:ts.ModuleKind.ESNext,
      target:ts.ScriptTarget.ESNext,removeComments:true,sourceMap:false},
    transformers:{before:transforms}
  }).outputText;
  const lower=[ts.transformES2019,ts.transformES2018,ts.transformES2017];
  // The TS generator helpers probe optional globals that are absent in the
  // native realm. Limit the specialization to generated helper code.
  function specializeHelpers(output){
    function specialize(name,pattern,value){
      if(words.has(name))return;
      const start=output.indexOf('var '+name+' = ');
      if(start<0)return;
      const end=output.indexOf('\n};',start);
      if(end<0)return;
      output=output.slice(0,start)+output.slice(start,end).replace(pattern,value)+output.slice(end);
    }
    specialize('__generator','(typeof Iterator === "function" ? Iterator : Object).prototype','Object.prototype');
    if(!output.includes('var __values = ')&&!words.has('__values'))
      specialize('__asyncValues','typeof __values === "function" ? __values(o) : o[Symbol.iterator]()','o[Symbol.iterator]()');
    return output;
  }
  try {return specializeHelpers(emit([...lower,ts.transformGenerators]));}
  catch(error){
    // Older syntax containing binding patterns also needs the destructuring pass.
    if(!String(error.message).includes('ObjectBindingPattern')&&!String(error.message).includes('ArrayBindingPattern'))throw error;
    return specializeHelpers(emit([...lower,ts.transformES2015,ts.transformGenerators]));
  }
}
