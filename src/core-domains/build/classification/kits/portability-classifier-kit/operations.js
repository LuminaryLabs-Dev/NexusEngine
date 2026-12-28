import {installedCalculations} from "../../../analysis/kits/dependency-analysis-kit/services.js";
import ts from "@typescript/typescript6";
import { operationsFor } from "../../../../../foundation/nexus.js";
import { CORE_DOMAIN_CATALOG } from "../../../../catalog.js";
import { contentIntegrity } from "../../../contracts.js";
import { functionGraph, calculationRegions } from "../../../analysis/kits/javascript-ast-kit/functions.js";

const kits=new Map(CORE_DOMAIN_CATALOG.kits.map(k=>[k.id,k]));
const root=new URL("../../../../../../",import.meta.url);
const code=fn=>Function.prototype.toString.call(fn);

async function serviceGraph(trace,fn,ports) {
  const entry=trace[0];
  if(!entry||!ts.isFunctionDeclaration(entry.n)||entry.n.parent!==entry.m.file||
      !entry.n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)||
      entry.n.name?.text!==fn.name||(await import(entry.m.url.href))[fn.name]!==fn)
    throw TypeError("No verified standalone calculation");
  const files=new Set(trace.map(v=>v.m.file));
  return functionGraph(files,(file,spec)=>spec.startsWith("nexusengine/domains/")?import.meta.resolve(spec):new URL(spec,file).href).root(entry.m.url.href,fn.name,ports);
}

function describeSites(trace) {
  const unique=new Map();
  for(const item of trace){
    const {m,n}=item;
    item.sites??=calculationRegions(n).map(r=>({...r,sourcePath:m.path,sourceHash:m.hash}));
    for(const site of item.sites)unique.set(m.path+"#"+site.start,site);
  }
  return [...unique.values()];
}

function runtimeReason(op,source) {
  if(op.contract)return "project transaction";
  if(op.usesEffects||op.effect)return "effect lifecycle";
  if([...Object.values(op.inputs),...Object.values(op.outputs)].includes("handle"))return "runtime handle";
  if(/\b(?:getState|applyCommand|getResource|setResource|setDescriptor|update)\s*\(/.test(source))return "state access";
  if(/\b(?:subscribe|dispatch|watchEvent|watch|wait|once|first)\s*\(/.test(source))return "event lifecycle";
  if(/\b(?:async|await)\b/.test(source))return "asynchronous implementation";
  return "no verified static function contract";
}

export async function classifyOperations(engine,operations) {
  const registry=operationsFor(engine),installed=installedCalculations(root),result=new Map();
  for(const op of operations) {
    const def=registry.resolve(op.id), kit=kits.get(op.owner);
    if(!def||def.owner!==op.owner||def.version!==op.version)throw Error("Operation identity mismatch "+op.id);
    const fn=def.service?engine.n[def.service][def.method]:def.execute;
    const source=code(fn);
    const identity=contentIntegrity(source);
    let reason=runtimeReason(def,source);
    const provider=def.capability;
    const record={id:op.id,version:op.version,owner:op.owner,identity,
      ...(def.service&&{service:def.service,method:def.method})};
    if(provider){
      result.set(op.id,{...record,support:"provider",capability:provider,reason:"declared provider contract"});
      continue;
    }
    if(def.pure&&["read","select"].includes(def.intrinsic)){
      result.set(op.id,{...record,support:"native",intrinsic:def.intrinsic});
      continue;
    }
    const signature=kit?.methods?.[def.method];
    const implementation=kit?.source?.module && await installed.locate(kit.source.module,source);
    const trace=await installed.trace(implementation);
    if(implementation)record.origin={module:implementation.m.path,offset:implementation.n.getStart(),
      dependencies:[...new Set(trace.map(({m})=>m.path))]};
    if(def.service&&Array.isArray(signature)&&/^function\s/.test(source)){
      try {
        const args=signature.map(s=>s.replace(/\?$/,""));
        const graph=await serviceGraph(trace,fn,args.map(key=>def.inputs[key]??def.optionalInputs?.[key]));
        const params=graph.functions.at(-1).params;
        if(args.length!==params.length||signature.some((s,i)=>s.endsWith("?")&&!params[i].default))
          throw TypeError("Incompatible optional or positional contract");
        result.set(op.id,{...record,support:"native",graph,args});
        continue;
      }catch(error){reason=error.message;}
    }
    const regions=describeSites(trace);
    result.set(op.id,{...record,regions,support:"javascript",reason,executionOwner:def.service?"service":"operation"});
  }
  return result;
}

export function describeOperation({graph,regions,...info}) {
  if(regions?.length)return {...info,decomposition:"mixed",calculations:regions.map(r=>({
    module:r.sourcePath,offset:r.start,implementation:r.key,operations:r.cost
  }))};
  return graph?{...info,implementation:graph.key,dependencies:graph.functions.map(f=>f.key)}:info;
}
