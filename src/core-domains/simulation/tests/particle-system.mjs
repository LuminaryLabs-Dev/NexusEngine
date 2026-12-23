import test from "node:test";
import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import {createSimulationKit,createParticleSystemKit,normalizeParticleDefinition,createParticleDefinitionOperation,createParticleCompositionOperation} from "nexusengine/domains/simulation";
import {createProceduralSpatialDomain,createVectorMathKit,spatial} from "nexusengine/domains/spatial";
import {createFactoryKit} from "nexusengine/domains/factory";
import {createSequenceKit} from "nexusengine/domains/runtime/sequence";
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
 const op=createParticleDefinitionOperation();
 const fixture=(name)=>JSON.parse(readFileSync(new URL("../../../../examples/factories/particles/"+name+".nexus",import.meta.url),"utf8"));
 const child=fixture("particle-leaf"),parent=fixture("particle-parent");
 const compose=createParticleCompositionOperation();
 const renderKits=["Contracts","Lifecycle","Device","Surface","Resource","Buffer","Geometry","Pipeline"].flatMap(key=>render["createRender"+key+"Domain"]());
 const a=engine({},[createDataKit(),createSequenceKit(),createFactoryKit({resolve:id=>[op,compose,child,parent].find(x=>x.id===id)}),...renderKits,...render.createRenderEffectsDomain()]);
 const result=await a.n.factory.open(parent.id).produce({base:{id:"impact",emitters:[{id:"flash",lifetimeTicks:1}]},child:spark,trigger:{id:"after",event:"death",emitter:"flash",delayTicks:1}});
 assert.deepEqual((await a.n.factory.reproduce(result.receipt)).outputs,result.outputs);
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
