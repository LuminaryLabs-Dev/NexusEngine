export const NEXUS_BUILD_ABI_VERSION = 1;

export const frameContract = Object.freeze({
  version: NEXUS_BUILD_ABI_VERSION, symbol: "nexus_frame_v1", stride: 8,
  lifecycle: Object.freeze(["start","pause","resume","shutdown"]),
  lifecycleSymbol: "nexus_lifecycle_v1", resourceSymbol: "nexus_frame_resources_v2",
  controls: Object.freeze(["connected","tracked","x","y","z","qx","qy","qz","qw","select","trigger","grip","stickX","stickY","primary","secondary","click"]),
  outputs: Object.freeze(["leftAmplitude","leftDuration","rightAmplitude","rightDuration"])
});

export function createRuntimeAbiService() {
  return Object.freeze({
    applicationValueContract(){const descriptor={schema:'nexusengine.native-values/1',owner:'one generated application runtime',values:['undefined','null','boolean','number','bigint-words','utf16-string','symbol','object-handle'],nodes:['object','array','map','set','weak-map','weak-set','namespace','iterator','error','native-provider-object','environment','compiled-function'],handles:'owner + slot + generation; never raw pointers',roots:'explicit retained roots plus scoped native allocation/read/snapshot roots; release retained roots exactly once',collection:'rooted native call/construct/job entry boundary tracing under net allocation pressure; explicit host collection; weak-map ephemerons, weak sets and iterator-safe tombstone compaction',execution:'ahead-of-time native function pointers; source text retained only as function metadata; no script parser/evaluator',limits:{defaultNodes:262144,defaultArrayElements:1000000,defaultProperties:65536,defaultNativeFrameDepth:256,dataSerializationDepth:128},faults:'internal typed carriers normalize to realm Error objects before catches/call returns; raw source thrown values retain identity; carriers cannot be stored or passed as application values',nativeProviders:'typed Rust payloads with traced references and ordinary object properties; selected host collation binding preserves UTF-16 and survives heap reset',jobs:'bounded FIFO native entries with queued/active values traced; explicit bounded host pump; reset clears pending work',reset:'new runtime ownership identity; old roots and handles rejected',transport:'named compiled exports receive/return native JSON data; no source expression evaluation; host controls job pumping; native calls collect at rooted entries',status:'bounded source-compiled runtime primitive; application and target proof required'};return Object.freeze({...descriptor,contentHash:contentIntegrity(stableJson(descriptor))});},
    numericContract(exports) {
      const functions=exports.map(record=>({module:record.modulePath,name:record.name,symbol:record.symbol,implementation:record.implementation,parameters:record.parameters.map(name=>({name,type:record.batch?'Float64Array':'f64'})),returns:record.result==='xyz'?'xyz':'f64',...(record.fields&&{layout:record.fields}),execution:'synchronous',...(record.errors?{errors:{profile:record.errors,status:'nexus_runtime_error_pending',clear:'nexus_runtime_error_clear',number:'nexus_runtime_error_number',message:'nexus_runtime_error_message_utf16',ownership:'thread-local until next call or explicit clear; message copied into caller-owned UTF-16 buffer'}}:{})}));
      const descriptor={schema:'nexusengine.numeric-runtime-abi/1',version:NEXUS_BUILD_ABI_VERSION,functions,ownership:'values-copied; no object handles',supported:['numeric-synchronous-functions'],unsupported:['native-promises','native-callbacks','native-object-handles','native-events']};
      return Object.freeze({...descriptor,contentHash:contentIntegrity(stableJson(descriptor))});
    },
    describe() {
      return Object.freeze({
        schema: "nexusengine.runtime-abi/1",
        version: NEXUS_BUILD_ABI_VERSION,
        frame: frameContract,
        handles: "u64",
        batchEncoding: "length-prefixed-json-v1",
        operations: Object.freeze(["capability.call", "event.emit", "resource.get", "resource.set"]),
        ambientApis: Object.freeze([])
      });
    }
  });
}

export default createRuntimeAbiService;
import { contentIntegrity, stableJson } from '../../../contracts.js';

// Resume with captured values if a numeric guard fails. Never replay getters.
export function bindCalculations(original, selected, api) {
    let boundary=original.length,prefix="__nexusValue";
    while(original.includes(prefix))prefix+="_";
    for(const fn of [...selected].sort((a,b)=>b.start-a.start)){
      if(fn.end>boundary||!(fn.start>=0&&fn.end>fn.start))throw Error("Invalid calculation span");
      boundary=fn.start;
      if(fn.captures){
        let cursor=fn.start,guarded="(()=>{",resume="";
        const args=[];
        for(const [i,{start,end}] of fn.captures.entries()){
          const local=prefix+i;
          args.push(local);
          resume+=original.slice(cursor,start)+local;
          guarded+="const "+local+"=("+original.slice(start,end)+");if(typeof "+local+"!=='number')return ("+resume+original.slice(end,fn.end)+");";
          cursor=end;
        }
        const replacement=guarded+"return "+api+"["+JSON.stringify(fn.symbol)+"]("+args.join(",")+");})()";
        original=original.slice(0,fn.start)+replacement+original.slice(fn.end);
        continue;
      }
      if(fn.batch){
        const arg=fn.parameters[0];
        const dispatch="if(typeof globalThis.Float64Array==='function'&&"+arg+" instanceof globalThis.Float64Array&&"+arg+".constructor===globalThis.Float64Array&&"+
          arg+".buffer instanceof globalThis.ArrayBuffer&&"+arg+".length<=16777216&&"+arg+"[Symbol.iterator]===globalThis.Float64Array.prototype[Symbol.iterator])return "+
          api+"["+JSON.stringify(fn.symbol)+"]("+arg+");";
        original=original.slice(0,fn.start+1)+dispatch+original.slice(fn.start+1);
        continue;
      }
      if(fn.region){
        const args=fn.parameters;
        const guard=args.map(n=>"typeof "+n+"==='number'").join("&&");
        const call=api+"["+JSON.stringify(fn.symbol)+"]("+args.join(",")+")";
        original=original.slice(0,fn.start)+"("+guard+"?"+call+":("+original.slice(fn.start,fn.end)+"))"+original.slice(fn.end);
        continue;
      }
      if(original[fn.start]!=="{"||original[fn.end-1]!=="}") throw Error("Invalid native export span");
      const guard="arguments.length==="+fn.parameters.length+fn.parameters.map(n=>"&&typeof "+n+"==='number'").join("");
      original=original.slice(0,fn.start+1)+"if("+guard+")return "+api+"["+JSON.stringify(fn.symbol)+"](...arguments);"+original.slice(fn.start+1);
    }
    return original;
}
