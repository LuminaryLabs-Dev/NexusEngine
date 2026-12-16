import assert from "node:assert/strict";
import {islandRandom} from "nexusengine/domains/physics/determinism";
import {workerFactory} from "./core-physics-execution-transport.mjs";
import {createPhysicsPool,createJobs,mergeJobs,executeJobs,scheduleJobs,orderCommands,stageEvents} from "nexusengine/domains/physics/execution";
const key={worldId:"w",epoch:0,stepId:0,topology:3,providerId:"core"};
const commands=[{id:"é",sequence:2},{id:"x",sequence:1}];
assert.deepEqual(orderCommands([...commands,commands[0]]),orderCommands([...commands].reverse()));
assert.throws(()=>orderCommands(commands,1));
assert.throws(()=>orderCommands([...commands,{id:"x",sequence:2}]));
assert.throws(()=>stageEvents(key,[{type:"enter",id:"a"},{type:"enter",id:"a"}]));
const bodies=["floor","z","x","y","a"].map((id,i)=>({id,inverseMass:+!!i,position:[i,0,0],velocity:[0,-1,0]}));
const contacts=bodies.slice(1).map(b=>({id:b.id,a:"floor",b:b.id,normal:[0,1,0]}));
const input={step:1/120,bodies,contacts};
const jobs=createJobs(key,1,input);
assert.equal(jobs.length,4);
const anchored=createJobs(key,1,{...input,bodies:[{...bodies[0],inversePrincipal:[0,0,0]},...bodies.slice(1)]});
assert.deepEqual(anchored.map(job=>job.ids),jobs.map(job=>job.ids));
assert.throws(()=>createJobs(key,1,{...input,topology:2}),/stale/);
assert.throws(()=>createJobs(key,1,{...input,tickId:1}),/stale/);
assert.equal(createJobs(key,1,{...input,joints:[{id:"j",type:"fixed",bodyA:"x",bodyB:"a"}]}).length,3);
assert.throws(()=>createJobs(key,1,{...input,bodies:bodies.slice(1)}));
assert.throws(()=>createJobs(key,1,{...input,bodies:[...bodies,{...bodies[1],id:"f",run(){}}]}));
assert.deepEqual(scheduleJobs(jobs,2),scheduleJobs([...jobs].reverse(),2));
assert.throws(()=>scheduleJobs(jobs,2,1));
const replies=executeJobs(structuredClone(jobs));
const expected=mergeJobs(jobs,[...replies].reverse(),[bodies[0]]);
for(const bad of [replies.slice(1),[...replies,replies[0]],executeJobs(createJobs(key,2,input))]) assert.throws(()=>mergeJobs(jobs,bad));
const invalid=structuredClone(replies);
invalid[0].bodies[0].velocity[0]=NaN;
assert.throws(()=>mergeJobs(jobs,invalid));
for(const count of [1,2,4]) {
  const listeners=[];
  const pool=createPhysicsPool({count,workerFactory:workerFactory(15,read=>listeners.push(read))});
  const draws=scheduleJobs(jobs,count).flatMap(lane=>lane.map(j=>[j.id,islandRandom("seed",j.id).next()]));
  assert.deepEqual(draws.sort(),jobs.map(j=>[j.id,islandRandom("seed",j.id).next()]).sort());
  await assert.rejects(pool.dispatch(key,1,{...input,topology:2}),/stale/);
  assert.equal(listeners.length,0);
  try {
    const result=await pool.dispatch(key,1,input);
    assert.deepEqual(result,expected);
    assert.equal(new Set(pool.trace().map(t=>t.workerId)).size,count);
    console.log(JSON.stringify(pool.trace()));
    const batch=Array.from({length:96},(_,i)=>({...bodies[1],id:"warm-"+i}));
    const large={step:input.step,bodies:[bodies[0],...batch],
      contacts:batch.map(b=>({...contacts[0],id:b.id,b:b.id}))};
    const intervals=[];
    for(let i=0;i<4;i++) {
      const warm=await pool.dispatch(key,10+i,large);
      assert.equal(warm.bodies.length,97);
      intervals.push(pool.trace());
    }
    console.log(JSON.stringify({count,intervals}));
    const pending=pool.dispatch(key,2,input);
    pool.reset();
    await assert.rejects(pending);
    assert.deepEqual(await pool.dispatch(key,3,input),result);
  } finally {pool.dispose();}
  assert(listeners.every(read=>read()===0));
  await assert.rejects(pool.dispatch(key,4,input));
}
const control=createPhysicsPool({count:4,workerFactory:workerFactory()});
try {
  const connected={...input,bodies:bodies.map(b=>({...b,position:[0,0,0]})),joints:bodies.slice(2).map(b=>({id:"lock-"+b.id,type:"fixed",bodyA:"z",bodyB:b.id}))};
  assert.equal(createJobs(key,3,connected).length,1);
  const single=await control.dispatch(key,3,connected);
  assert(single.ok && single.steps[0].islands.length===1);
  assert.equal(control.trace().length,0);
} finally {control.dispose();}
const timeout=createPhysicsPool({count:1,timeoutMs:1,workerFactory:workerFactory(200)});
try {await assert.rejects(timeout.dispatch(key,2,input),/timed out/);} finally {timeout.dispose();}
