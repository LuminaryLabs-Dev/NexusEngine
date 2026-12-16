import assert from "node:assert/strict";
import * as d from "nexusengine/domains/physics/diagnostics";
import {host,boot,p} from "./core-physics-qualification-host.mjs";
const {n}=host(),b=n.physicsBodyRegistry;
for(const kind of ["static","dynamic","kinematic"]) b.defineBody({operationId:kind,body:{identity:{id:kind},type:{kind}}});
const report=d.bodyReport(b,2);
assert.equal(report.total,3);
assert.equal(report.bodies.length,2);
assert.throws(()=>report.bodies[0].position[0]=18);
assert.equal(d.debugDescriptors(b,{capacity:1}).length,1);
assert.equal(d.debugDescriptors(b,{visible:false}).length,0);
const errors=d.createErrorReport(2),profiler=d.createProfiler(2);
for(let i=0;i<3;i++) {errors.add({fatal:!i});profiler.record({total:i});}
assert.equal(errors.read().recent.length,2);
assert.equal(errors.read().fatal,1);
assert.equal(profiler.read().summary.p95,2);
assert.deepEqual(d.queryReport([{id:"a",hits:[1]},{id:"b",hits:[]},{id:"c",status:"unsupported"}]).counts,
  {hit:1,miss:1,unsupported:1,error:0});
assert.deepEqual(d.capabilityReport({native:["fixed"],projected:["motor"]},["fixed","motor","x"]),
  {core:[],native:["fixed"],projected:["motor"],unavailable:["x"]});
assert.throws(()=>d.debugDescriptors(b).pop());
assert.equal(d.contactReport([],[{type:"sensor.exit"}]).phases.exit,1);
assert.equal(d.capabilityReport({native:[],projected:[],shapes:["box"]},["box"]).native.length,1);
const e=host();boot(e);
const pipeline=p.createPhysicsPipeline(e,{worldId:"diagnostic",profiler:{record(){throw Error("lost telemetry");}}});
assert.equal(pipeline.step().receipt.stepId,0);
assert(!pipeline.failure());
assert.equal(d.stepReport(null,{phase:"commit"}).status,"rolled-back");
