// Optional Node benchmark. Timings exclude startup. Compare JSON reports across revisions.
import {Worker,isMainThread,parentPort,threadId} from 'node:worker_threads'
import {createFixedStepSolverKit} from 'nexusengine/domains/physics/solver/fixed-step-solver'
import {createEngine} from 'nexusengine/engine'
const dt=1/120
function leaf(){const engine=createEngine();createFixedStepSolverKit().install({engine});if(isMainThread) createIslandSolverKit().install({engine});return engine.n}
import {createHash} from 'node:crypto'
import {createIslandSolverKit} from 'nexusengine/domains/physics/solver/island-solver'
import assert from 'node:assert/strict'
const n=leaf(),normal=[0,1,0],floor={position:[0,0,0],velocity:[0,0,0],inverseMass:0}
function run({jobs,ticks,stop}){
 const cancel=new Int32Array(stop)
 return jobs.map(({id,bodies,rows})=>{
  let state=bodies,contacts=0
  for(let t=0;t<ticks;t++){
   if(Atomics.load(cancel,0))throw Error('cancelled')
   for(let i=1;i<state.length;i++)state[i].velocity[1]-=9.81*dt
   const active=rows.filter(({a,b})=>state[b].position[1]-state[a].position[1]+dt*(state[b].velocity[1]-state[a].velocity[1])<=1.00001)
   contacts+=active.length
   state=n.physicsFixedStepSolver.solve(state,{step:dt,delta:dt},active,16).bodies
  }
  return {id,state:state.slice(1),contacts}
 })
}
if(!isMainThread){
 parentPort.on('message',data=>{try{parentPort.postMessage({out:run(data),threadId})}catch(e){parentPort.postMessage({error:e.message})}})
 parentPort.postMessage('ready')
}else{
 const bodies=[floor],edges=[]
 for(let i=0;i<1000;i++){
   const b=i+1
   bodies.push({position:[(i/5|0)%20*2,i%5+1+(i%7)*.06,Math.floor(i/100)*2],inverseMass:1,velocity:[0,0,0]})
   edges.push({a:i%5?i:0,b,normal})
 }
 const islands=n.physicsIslandSolver.solve(bodies,edges)
 assert.equal(islands.length,200)
 const jobs=islands.map((ids,id)=>({id,bodies:[floor,...ids.map(i=>bodies[i])],rows:ids.map((_,i)=>({a:i,b:i+1,normal}))}))
 const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
 const ticks=120,report=[]
 const control=()=>new SharedArrayBuffer(4)
 let start=performance.now()
 const baseline=run({jobs:structuredClone(jobs),ticks,stop:control()})
 const hash=digest(baseline)
 report.push({workers:0,ms:performance.now()-start,hash})
 const minHeight=Math.min(...baseline.flatMap(j=>j.state.map(b=>b.position[1])))
 assert(minHeight>.98)
 function send(w,payload){
   return new Promise((resolve,reject)=>{
    function clean(){w.off('message',message);w.off('error',fail);w.off('exit',exit)}
    function message(v){clean();v.error?reject(Error(v.error)):resolve(v)}
    function fail(e){clean();reject(e)}
    function exit(){fail(Error('worker lost'))}
    w.once('message',message);w.once('exit',exit);w.once('error',fail)
    if(payload)w.postMessage(payload)
   })
 }
 const pool=[]
 try{
 for(const count of [1,2,4,8]){
   const ready=[]
   while(pool.length<count){let w=new Worker(new URL(import.meta.url),{resourceLimits:{maxOldGenerationSizeMb:96,maxYoungGenerationSizeMb:12}});pool.push(w);ready.push(send(w))}
   await Promise.all(ready)
   const stop=control()
   const dispatch=async()=>{
     const data=await Promise.all(pool.map((w,i)=>send(w,{jobs:jobs.filter(j=>j.id%count===i),ticks,stop})))
     assert.equal(new Set(data.map(x=>x.threadId)).size,count)
     return data.flatMap(d=>d.out).sort((a,b)=>a.id-b.id)
   }
   const cpu=process.cpuUsage();start=performance.now()
   const out=await dispatch(),ms=performance.now()-start
   assert.equal(digest(out),hash)
   report.push({workers:count,ms,hash,cpu:process.cpuUsage(cpu),rss:process.memoryUsage().rss})
   console.error(count,ms)
   if(count===2){
     const flight=dispatch();Atomics.store(new Int32Array(stop),0,1)
     await assert.rejects(flight,/cancelled/)
     // Drain or replace all participants before a retry. Never commit partial batches.
     await Promise.all(pool.splice(0).map(w=>w.terminate()))
   }
 }
 await Promise.all(pool.splice(2).map(w=>w.terminate()))
 const x=pool.pop(),flight=send(x,{jobs,ticks:500,stop:control()})
 const test=assert.rejects(flight,/worker lost/);await x.terminate();await test
 assert.equal(digest((await send(pool[0],{jobs,ticks,stop:control()})).out),hash)
 console.log(JSON.stringify({report,minHeight,ticks,islands:islands.length,dynamic:1000,contacts:baseline.reduce((v,j)=>v+j.contacts,0),cancel:true,lossRetry:true},null,2))
 }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
