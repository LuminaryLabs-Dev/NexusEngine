import { contentIntegrity, stableJson } from "../../../contracts.js";

export function createCrossRuntimeParityService() {
  function compare(reference, candidate, metadata = {}) {
    const referenceHash = contentIntegrity(stableJson(reference));
    const candidateHash = contentIntegrity(stableJson(candidate));
    const ok = referenceHash === candidateHash;
    return Object.freeze({
      schema: "nexusengine.cross-runtime-parity-proof/1",
      ok,
      status: ok ? "passed" : "failed",
      sourceAstHash: metadata.sourceAstHash ?? null,
      referenceHash,
      candidateHash
    });
  }

  function compareExecution(reference,candidate,{absolute=0,relative=0,...metadata}={}) {
    if(![absolute,relative].every(v=>Number.isFinite(v)&&v>=0))throw TypeError("Invalid parity tolerance");
    const differences=[];
    function visit(a,b,path) {
      if(typeof a==="number"&&typeof b==="number") {
        if(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=absolute+relative*Math.max(Math.abs(a),Math.abs(b)))return;
      } else if(a===b)return;
      else if(a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)){
        for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
          if(!Object.hasOwn(a,key)||!Object.hasOwn(b,key))differences.push([...path,key]);
          else visit(a[key],b[key],[...path,key]);
        }
        return;
      }
      differences.push(path);
    }
    visit(reference,candidate,[]);
    const exact=compare(reference,candidate,metadata),ok=!differences.length;
    return Object.freeze({...exact,absolute,relative,ok,status:ok?"passed":"failed",differences});
  }
  return Object.freeze({ compare,compareExecution });
}

export default createCrossRuntimeParityService;
