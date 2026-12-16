import { sha256Integrity } from "../../../foundation/sha256.js";
import { createSeededRandom } from "../../../foundation/seeded-random.js";
import { identity, finite, index, byId, canonical, detached, unique, requireValue as check } from "../integration/integration-contracts.js";

export function deterministicOrder(rows) {
  unique(rows);
  return detached([...rows].sort(byId));
}
export function islandRandom(seed,islandId,stream="default") {
  return createSeededRandom(canonical([seed,identity(islandId),identity(stream)]));
}
export function fixedTime(tick,delta=1/120) {
  check(finite(delta)>0,"invalid clock interval");
  return finite(index(tick)*delta);
}
export function stateHash({telemetry,timings,workerId,...state}) {
  return sha256Integrity(canonical(["nexusengine.physics-digest/1",state]));
}
export function firstDifference(expected,actual,tick=0) {
  function walk(a,b,path) {
    if (a===b) return null;
    if (a && b && typeof a==="object" && typeof b==="object" && Array.isArray(a)===Array.isArray(b)) {
      for (const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()) {
        const found=walk(Object.hasOwn(a,k)?a[k]:undefined,Object.hasOwn(b,k)?b[k]:undefined,[...path,k]);
        if (found) return found;
      }
      return null;
    }
    return {tick,owner:path[0],record:path[1],field:path.slice(2).join("."),path,expected:a,actual:b};
  }
  return walk(expected,actual,[]);
}
function layout(owners) {
  unique(owners);
  return owners.map(o=>{
    check(typeof o.capture==="function" && typeof o.restore==="function","incomplete checkpoint participant");
    return [o.id,index(o.version??1)];
  });
}
export function captureCheckpoint(world,owners) {
  const payload={schema:"nexusengine.physics-checkpoint/1",world,layout:layout(owners),values:owners.map(o=>o.capture())};
  return detached({...payload,digest:stateHash(payload)});
}
function sync(value) {
  check(!value?.then,"async checkpoint participant");
}
export function restoreCheckpoint(world,owners,snapshot) {
  const {digest,...payload}=snapshot;
  check(payload.schema==="nexusengine.physics-checkpoint/1" && digest===stateHash(payload) &&
    canonical(world)===canonical(payload.world) && canonical(layout(owners))===canonical(payload.layout) &&
    payload.values.length===owners.length,"incompatible physics checkpoint");
  owners.forEach((o,i)=>sync(o.validate?.(structuredClone(payload.values[i]))));
  const before=captureCheckpoint(world,owners);
  function apply(checkpoint) {
    owners.forEach((o,i)=>sync(o.restore(structuredClone(checkpoint.values[i]))));
    check(captureCheckpoint(world,owners).digest===checkpoint.digest,"checkpoint drift");
  }
  try {apply(snapshot);}
  catch(error) {
    try {apply(before);}
    catch(rollback) {throw new AggregateError([error,rollback],"physics rollback failed");}
    throw error;
  }
  return digest;
}
export async function replayFrames(recording,advance) {
  let previous;
  for (const {tick,input,state} of recording) {
    check(previous===undefined || previous+1===tick,"replay gap");
    const result=await advance(structuredClone(input),index(tick));
    if (stateHash(result)!==stateHash(state)) return {ok:false,difference:firstDifference(state,result,tick)};
    previous=tick;
  }
  return {ok:true,ticks:recording.length};
}
