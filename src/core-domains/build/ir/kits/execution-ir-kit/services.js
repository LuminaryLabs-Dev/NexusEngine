import {
  EXECUTION_IR_SCHEMA,
  contentIntegrity,
  stableJson
} from "../../../contracts.js";

function executionOrder(modules) {
  const byPath = new Map(modules.map((module) => [module.path, module]));
  const dependencies = new Map(modules.map((module) => [
    module.path,
    new Set(module.imports.filter((entry) => !entry.external && entry.resolved && byPath.has(entry.resolved)).map((entry) => entry.resolved))
  ]));
  const order = [];
  const remaining = new Set(byPath.keys());
  while (remaining.size) {
    const ready = [...remaining].filter((modulePath) => [...dependencies.get(modulePath)].every((dependency) => !remaining.has(dependency))).sort();
    if (!ready.length) break;
    for (const modulePath of ready) {
      remaining.delete(modulePath);
      order.push(modulePath);
    }
  }
  return {
    order,
    cycles: remaining.size ? [Object.freeze([...remaining].sort())] : []
  };
}

export function createExecutionIrService() {
  function create(kitIr) {
    const sorted = executionOrder(kitIr.modules);
    const modules=new Map(kitIr.modules.map(module=>[module.path,module]));
    const linkDiagnostics=[];
    const imports=new Map();
    for(const module of kitIr.modules){
      const bindings=(module.nativeImports??[]).map(record=>({...record,modulePath:module.imports.find(edge=>edge.specifier===record.specifier&&!edge.external)?.resolved??null}));imports.set(module.path,bindings);
      if(module.nativeDiagnostics?.length||!module.nativeFunctions?.length)continue;
      for(const binding of bindings){const target=modules.get(binding.modulePath),definition=target?.nativeFunctions?.find(definition=>definition.name===binding.imported&&definition.exported!==false);
        if(!target||target.nativeDiagnostics?.length||!definition){linkDiagnostics.push({code:'native-import-unresolved',path:module.path,import:binding});continue;}
        function visit(value){if(!value||typeof value!=='object')return;if(value.kind==='call'&&value.name===binding.name&&value.args?.length!==definition.parameters.length)linkDiagnostics.push({code:'native-import-arity',path:module.path,import:binding});for(const item of Object.values(value))if(Array.isArray(item))item.forEach(visit);else visit(item);}
        module.nativeFunctions.forEach(visit);
      }
    }
    const invalid=new Set(linkDiagnostics.map(record=>record.path));
    let changed=true;while(changed){changed=false;for(const [source,bindings]of imports)if(!invalid.has(source)&&bindings.some(binding=>invalid.has(binding.modulePath))){invalid.add(source);linkDiagnostics.push({code:'native-import-invalid-dependency',path:source});changed=true;}}
    const operations = sorted.order.map((modulePath, sequence) => {
      const module = kitIr.modules.find((entry) => entry.path === modulePath);
      return Object.freeze({
        id: `evaluate:${modulePath}`,
        sequence,
        kind: "evaluate-module",
        modulePath,
        inputs: Object.freeze(module.imports.filter((entry) => !entry.external && entry.resolved).map((entry) => entry.resolved).sort()),
        capabilities: module.effects,sites:module.sites,
        nativeFunctions: module.nativeFunctions,
        imports: module.imports.filter(entry=>entry.resolved).map(({specifier,resolved})=>({specifier,resolved})),
        nativeImports: imports.get(modulePath)??[]
      });
    });
    const functions = new Map((kitIr.document?.functions??[]).map(f=>[f.key,f]));
    for(const operation of operations)for(const fn of operation.nativeFunctions??[])
      for(const node of fn.functions??[])functions.set(node.key,node);
    const sites=[...operations.flatMap(op=>op.nativeFunctions.map(fn=>({module:op.modulePath,fn}))),
      ...(kitIr.document?.bridges??[]).map(fn=>({module:fn.sourcePath??kitIr.document.entry,fn}))];
    const payload = {
      calculations:sites.map(({module,fn})=>({module,name:fn.name,key:fn.key??contentIntegrity(stableJson(fn)),
        kind:fn.region?"expression":fn.batch?"batch":fn.fields?"service":"function",
        ...(fn.start!==undefined&&{start:fn.start,end:fn.end})})),
      functions:[...functions.values()],
      ...(kitIr.document&&{document:{entry:kitIr.document.entry,operations:kitIr.document.operations,bridges:kitIr.document.bridges,native:kitIr.document.native}}),
      schema: EXECUTION_IR_SCHEMA,
      sourceKitIrHash: kitIr.contentHash,
      operations,
      cycles: sorted.cycles,
      linkDiagnostics
    };
    return Object.freeze({ ...payload, contentHash: contentIntegrity(stableJson(payload)) });
  }

  function application(kitIr){const payload={schema:'nexusengine.application-execution-ir/1',sourceKitIrHash:kitIr.contentHash,entry:kitIr.entry,body:kitIr.body,functions:kitIr.functions,exports:kitIr.exports,imports:kitIr.imports??[],diagnostics:kitIr.diagnostics};return Object.freeze({...payload,contentHash:contentIntegrity(stableJson(payload))});}
  function applicationBundle({modules,entry,moduleGraph,workers=[]}){
   const byPath=new Map(modules.map(module=>[module.entry,module])),diagnostics=modules.flatMap(module=>module.diagnostics.map(item=>({...item,path:module.entry}))),links=[];
   for(const module of modules)for(const binding of module.imports??[]){const target=moduleGraph.modules.find(record=>record.path===module.entry)?.imports.find(edge=>edge.specifier===binding.specifier&&!edge.external)?.resolved;const dependency=byPath.get(target);if(!dependency){diagnostics.push({code:'application-import-unresolved',category:'error',path:module.entry,binding});continue;}const exported=['side-effect','namespace','dynamic'].includes(binding.kind)?null:dependency.exports.find(item=>item.name===binding.imported);if(!['side-effect','namespace','dynamic'].includes(binding.kind)&&!exported){diagnostics.push({code:'application-export-unresolved',category:'error',path:module.entry,binding});continue;}links.push({kind:binding.kind,specifier:binding.specifier,from:module.entry,to:target,id:binding.id??null,targetId:exported?.id??null});}
   const visited=new Set(),visiting=new Set(),order=[];function visit(path){if(visited.has(path)||visiting.has(path))return;visiting.add(path);for(const link of links.filter(link=>link.from===path))visit(link.to);visiting.delete(path);visited.add(path);order.push(path);}if(!byPath.has(entry))diagnostics.push({code:'application-entry-missing',category:'error'});else visit(entry);
   for(const worker of workers){
    if(!byPath.has(worker))diagnostics.push({code:'application-worker-missing',category:'error',worker});
    else visit(worker);
   }
   const selected=modules.filter(module=>visited.has(module.entry));const payload={schema:'nexusengine.application-bundle-ir/1',entry,workers,modules:selected,links:links.filter(link=>visited.has(link.from)),order,diagnostics:diagnostics.filter(item=>!item.path||visited.has(item.path)),sourceHashes:selected.map(module=>({path:module.entry,hash:module.contentHash}))};return Object.freeze({...payload,contentHash:contentIntegrity(stableJson(payload))});
  }

  return Object.freeze({ create,application,applicationBundle });
}

export default createExecutionIrService;
