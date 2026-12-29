import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import {createSimulationKit,createParticleSystemKit}
  from "nexusengine/domains/simulation";
import {createProceduralSpatialDomain,createVectorMathKit}
  from "nexusengine/domains/spatial";
function glint(lifetimeTicks) {
  const p = createEngine({kits:[createSimulationKit(),
    ...createProceduralSpatialDomain(),createVectorMathKit(),
    createParticleSystemKit({seed:"dock",tickSeconds:1/60})]}).n.particleSystem;
  const definition = {id:"glint",
    emitters:[{id:"halo",count:1,lifetimeTicks}]};
  p.launch({operationId:"R17-glint",definition,origin:[0.8,1.5,0]});
  return Array.from({length:8},(_,i)=>{
    const {events} = p.advance({operationId:"frame-"+i}).result;
    return {events:events.map(e=>e.event),count:p.frame().particles.length};
  });
}
const short = glint(1), long = glint(6);
assert.ok(short.some(t=>t.events.includes("birth")));
assert.ok(short.some(t=>t.events.includes("death")));
assert.ok(short.every(t=>t.count===0));
assert.ok(long.some(t=>t.count>0));
assert.equal(long.at(-1).count,0);
assert.deepEqual(long,glint(6));
console.table(long);
