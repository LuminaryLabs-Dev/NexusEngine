import test from "node:test";
import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import {createSimulationKit,createParticleSystemKit,normalizeParticleDefinition} from "nexusengine/domains/simulation";
import {createProceduralSpatialDomain,createVectorMathKit,spatial} from "nexusengine/domains/spatial";
import {createAuthoringDomain} from "nexusengine/domains/authoring";
import {createDataKit} from "nexusengine/domains/runtime/data";
import * as render from "nexusengine/domains/render";
import {readFileSync} from "node:fs";
const zero=[0,0,0], range=(a,b=a)=>({min:a,max:b});
const field=spatial.field.vector({dimensions:3,components:[0,2,0].map(bias=>spatial.field.scalar({dimensions:3,bias}))}).descriptor;
const spark={id:"spark",emitters:[{id:"spark",count:2,lifetimeTicks:3,layer:2,velocity:range([-1,1,0],[1,2,0])}]};
const smoke={id:"smoke",emitters:[{id:"smoke",count:1,layer:3,lifetimeTicks:6,field}]};
const impact={id:"impact",emitters:[{id:"flash",layer:1,count:1,lifetimeTicks:1},{id:"debris",layer:0,count:2,lifetimeTicks:2,velocity:range([-1,0,0],[1,1,0])}],children:[
  {id:"spark-on-death",event:"death",emitter:"debris",delayTicks:1,maxActivations:2,definition:spark},
  {id:"smoke-after",event:"tick",atTick:1,delayTicks:1,definition:smoke}
]};
function engine(config={},extra=[]) {
 return createEngine({kits:[createSimulationKit(),...createProceduralSpatialDomain(),createVectorMathKit(),createParticleSystemKit(config),...extra]});
}
function replay(n,def=impact,steps=7) {
 n.launch({operationId:"launch",definition:def,origin:zero});
 return Array.from({length:steps},(_,i)=>{const r=n.advance({operationId:"tick-"+i});return {receipt:r.result,frame:n.frame()};});
}
test("fixed ticks, nested death and scheduled children, deterministic state and reset",()=>{
 const a=engine({tickSeconds:.1}),b=engine({tickSeconds:.1});
 const rows=replay(a.n.particleSystem), replayed=replay(b.n.particleSystem);
 assert.deepEqual(rows,replayed);
 assert.equal(rows[0].receipt.events.filter(e=>e.event==="birth").length,3);
 assert.equal(rows[1].receipt.events.filter(e=>e.event==="death").length,2);
 assert.equal(rows[2].receipt.events.filter(e=>e.event==="birth").length,5);
 assert.equal(rows[2].frame.particles.filter(p=>p.layer===2).length,4);
 const sm=rows[3].frame.particles.find(p=>p.layer===3);
 assert(sm.position[1]>.02&&sm.velocity[1]>.2);
 assert.deepEqual(rows[2].frame.particles.map(p=>p.layer),[2,2,2,2,3]);
 a.n.particleSystem.reset();assert.equal(a.n.particleSystem.frame().tick,0);
 assert.deepEqual(replay(a.n.particleSystem),rows);
});
test("idempotency, snapshot continuation, isolated inputs and contact route",()=>{
 const a=engine(),p=a.n.particleSystem;
 const effect={id:"contact",emitters:[{id:"trail",lifetimeTicks:4}],children:[{id:"bounce",event:"contact",emitter:"trail",delayTicks:1,definition:spark}]};
 p.launch({operationId:"L",definition:effect});p.advance({operationId:"T0"});
 const pid=p.frame().particles[0].id;
 const r=p.advance({operationId:"T1",contacts:[pid]});assert.deepEqual(p.advance({operationId:"T1",contacts:[pid]}),r);
 assert.throws(()=>p.advance({operationId:"T1",contacts:[]}),/different content/);
 const snap=p.getSnapshot();const b=engine().n.particleSystem;b.loadSnapshot(snap);
 const invalid=structuredClone(snap);invalid.particleState.particles[0].position=[1,2];
 assert.throws(()=>p.loadSnapshot(invalid),/position/);assert.deepEqual(p.getSnapshot(),snap);
 assert.throws(()=>p.update({particleState:{}}),/typed particle/);
 assert.deepEqual(b.advance({operationId:"T2"}),p.advance({operationId:"T2"}));
 assert.equal(p.frame().particles.filter(x=>x.layer===2).length,2);
 const f=p.frame();f.particles[0].position[0]=999;assert.notEqual(p.frame().particles[0].position[0],999);
});
test("bad definitions, budget and unknown contact rollback",()=>{
 const p=engine({maxParticles:1}).n.particleSystem;
 assert.throws(()=>normalizeParticleDefinition({id:"bad",emitters:[{id:"x",lifetimeTicks:0}]}));
 assert.throws(()=>normalizeParticleDefinition({id:"bad",emitters:[{id:"x",field:spatial.noise.value({dimensions:3}).descriptor}]}),/vector/);
 p.launch({operationId:"L",definition:impact});
 const s=p.getSnapshot();assert.throws(()=>p.advance({operationId:"T"}),/capacity/);assert.deepEqual(p.getSnapshot(),s);
 assert.throws(()=>p.advance({operationId:"C",contacts:["unknown"]}),/contact/);assert.deepEqual(p.getSnapshot(),s);
});
test("factory nested production returns reusable definition and replayable runtime instances",async()=>{
 const fixture=(name)=>JSON.parse(readFileSync(new URL("../../../../examples/factories/particles/"+name+".nexus",import.meta.url),"utf8"));
 const child=fixture("particle-leaf"),parent=fixture("particle-parent");
 const renderKits=["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Geometry","Pipeline"].flatMap(key=>render["createRender"+key+"Domain"]());
 const a=engine({},[createDataKit(),...renderKits,...render.createRenderEffectsDomain()]);
 const result=await a.n.sequence.run({...parent,definitions:[child]},{base:{id:"impact",emitters:[{id:"flash",lifetimeTicks:1}]},child:spark,trigger:{id:"after",event:"death",emitter:"flash",delayTicks:1}},{record:true});
 assert.deepEqual((await a.n.sequence.reproduce(result.receipt)).outputs,result.outputs);
 const p=a.n.particleSystem;p.launch({operationId:"L1",definition:result.outputs.definition,origin:zero});
 p.launch({operationId:"L2",definition:result.outputs.definition,origin:[7,0,0]});
 p.advance({operationId:"T0"});p.advance({operationId:"T1"});
 const frame=p.frame();
 assert.equal(new Set(frame.particles.map(x=>x.id)).size,4);
 assert.equal(new Set(frame.particles.map(x=>x.instanceId)).size,2);
 const live=a.n.renderParticleRender.evaluate(frame.particles.map(x=>({id:x.id,position:x.position,velocity:zero,birth:0,lifetime:1})),0);
 assert.deepEqual(live.map(x=>x.position),frame.particles.map(x=>x.position));
});
test("layer order only changes frame ordering, not particle motion or events",()=>{
 const a=engine(),b=engine();
 const reversed=structuredClone(impact);reversed.emitters.forEach(e=>e.layer=-e.layer);
 const runA=replay(a.n.particleSystem),runB=replay(b.n.particleSystem,reversed);
 const motion=rows=>rows.map(row=>({events:row.receipt.events,particles:row.frame.particles.map(({layer,...p})=>p).sort((a,b)=>a.id<b.id?-1:1)}));
 assert.deepEqual(motion(runA),motion(runB));
});

test("water contact, offline/live parity, appearance, bounded neighbors and independent clocks",async()=>{
  const name=new URL("../../../../examples/kit-integration/WaterSplash.nexus",import.meta.url);
  const doc=JSON.parse(readFileSync(name,"utf8")), config=doc.defaults.config;
  const e=engine(config,[createDataKit(),...createAuthoringDomain(),...["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Geometry","Pipeline","Effects"].flatMap(key=>render["createRender"+key+"Domain"]())]),p=e.n.particleSystem;
  const {outputs,receipt}=await e.n.sequence.run(doc,{}, {record:true});
  assert.deepEqual((await e.n.sequence.reproduce(receipt)).outputs,outputs);
  assert.equal(outputs.events.filter(x=>x.event==="contact"&&x.instanceId==="i1").length,1);
  const seen=[];const off=e.n.realtime.events.subscribe("particles.contact",e=>seen.push(e));
  p.launch({operationId:"start",definition:outputs.definition,origin:doc.defaults.origin});
  let max=0;
  for(const expected of outputs.frames) {
    e.tick(config.tickSeconds);
    assert.deepEqual(p.frame(),expected);
    max=Math.max(max,p.frame().particles.length);
    if(expected.tick===24) {
      const q=p.frame().particles.find(x=>x.emitterId==="jets");
      const style=e.n.renderParticleRender.appearance(q,p.tickSeconds);
      assert(style.trail && style.length>style.size && style.parameters.roughness>0);
      const save=p.getSnapshot();
      assert.throws(()=>p.advance({operationId:"twice"}),/manual/);
      p.control({operationId:"pause",action:"pause"});
      e.tick(config.tickSeconds);assert.deepEqual(p.frame(),expected);
      p.loadSnapshot(save);
    }
  }
  off();
  assert(max>=100 && seen.length>1);
  assert.equal(p.hasWork(),false);
  const resets=[];
  const unsubscribe=e.n.realtime.events.subscribe("particles.reset",data=>resets.push(data));
  const clear={id:"Clear",version:"1",inputs:{},steps:[{id:"clear",use:"particles.control",bind:{action:{value:"reset"}}}],outputs:{tick:"clear.tick"}};
  assert.deepEqual(await e.n.sequence.run(clear),{tick:0});
  assert.equal(resets.length,1);
  unsubscribe();
  assert.deepEqual(p.frame(),{tick:0,particles:[]});
});
test("automatic advancement needs no Sequence and manual control never doubles a frame",()=>{
  const e=createEngine({sequence:false,kits:[createSimulationKit(),...createProceduralSpatialDomain(),createVectorMathKit(),createParticleSystemKit()]});
  const p=e.n.particleSystem;
  for(const id of ["one","two"])p.launch({operationId:id,definition:spark});
  p.control({operationId:"hold",action:"pause",instanceId:"i1"});
  e.tick(1/60);assert.equal(p.frame().tick,1);assert.equal(p.frame().particles.length,2);
  p.control({operationId:"go",action:"resume",instanceId:"i1"});
  e.tick(1/60);assert.equal(p.frame().particles.length,4);
  p.control({operationId:"drive",action:"manual"});
  e.tick(1/60);assert.equal(p.frame().tick,2);
  p.advance({operationId:"step"});assert.equal(p.frame().tick,3);
  p.control({operationId:"kill",action:"stop"});assert.equal(p.hasWork(),false);
});

test("opt-in cross-instance forces respect reciprocal masks and isolate ungrouped launches",()=>{
  function pair(group,mask=3) {
    const {n}=engine();
    for(const [index,x] of [0,.25].entries()){
      const neighbors={radius:1,...(group?{group}:{}),mask,layer:1<<index,cohesion:4,pressure:1,surfaceTension:.5};
      n.particleSystem.launch({operationId:"pair-"+index,origin:[x,0,0],
        definition:{id:"drop",emitters:[{id:"fluid",neighbors}]}});
    }
    n.particleSystem.advance({operationId:"frame"});
    return n.particleSystem.frame().particles.map(p=>p.velocity[0]);
  }
  assert.deepEqual(pair(undefined),[0,0]);assert.deepEqual(pair("shared",1),[0,0]);
  const [a,b]=pair("shared");assert(a>0);assert.equal(a,-b);
});
test("moving world colliders use relative velocity and transmit contact motion to children",()=>{
  const {n}=engine({tickSeconds:.1});
  const definition={id:"world",emitters:[{id:"a",collision:{world:true,bounce:1,radius:.05}}],
    children:[{id:"spray",event:"contact",inheritVelocity:.5,normalSpeed:1,definition:{id:"spray",emitters:[{id:"b"}]}}]};
  const collider={id:"moving",shape:{id:"plane",type:"box",halfExtents:[2,.05,2]},
    pose:{position:[0,-.2,0]},velocity:[0,2,0]};
  const sample=n.particleSystem.sample({definition,ticks:2,worlds:{0:{colliders:[collider]}}});
  assert.equal(sample.events.filter(e=>e.event==="contact").length,1);
  assert.equal(sample.frames[0].particles[0].velocity[1],4);
  assert.equal(sample.frames[1].particles.find(p=>p.emitterId==="b").velocity[1],3);
});
test("particle births share the area-weighted authoring surface sampler",async()=>{
  const {n}=engine({},createAuthoringDomain());
  const {mesh}=await n.sequence.run({id:"Box",version:"1",inputs:{},steps:[{id:"box",use:"geometry.primitive",
    bind:{parameters:{value:{type:"box",size:2}}}}],outputs:{mesh:"box.mesh"}});
  const definition={id:"source",emitters:[{id:"surface",count:10,surface:{mesh,normalYMin:.99,normalSpeed:3}}]};
  const sample=()=>n.particleSystem.sample({definition,ticks:1});
  const first=sample();assert.deepEqual(first,sample());
  assert(first.frames[0].particles.every(p=>Math.abs(p.position[1]-1.05)<1e-6));
});
