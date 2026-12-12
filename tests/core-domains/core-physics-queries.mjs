import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as p from "nexusengine/domains/physics";
const engine = createEngine({kits:["Contracts","Body","Shape","Material","Collider","Detection","Queries"]
  .flatMap(name=>p["createPhysics"+name+"Domain"]())});
const n = engine.n;
assert.equal(p.PHYSICS_QUERIES_KIT_MANIFESTS.length,11);
for (const manifest of p.PHYSICS_QUERIES_KIT_MANIFESTS) {
  const entry = await import("nexusengine"+manifest.source.publicSubpath.slice(1));
  const api = n[manifest.apiName], before = api.getSnapshot();
  engine.installKit(entry[manifest.source.exportName]());
  assert.equal(n[manifest.apiName],api);
  assert.throws(()=>api.query(null,{}));
  api.reset();
  api.loadSnapshot(before);
  assert.deepEqual(api.getSnapshot(),before);
}
const origin = [0,0,0], end = [10000,0,0];
const shape = {type:"sphere",id:"circle",radius:1};
const ball = {id:"z",shape,pose:{position:[5,0,0]}};
const box = {id:"a",shape:{type:"box",id:"crate",halfExtents:[1,2,1]},pose:ball.pose,filter:{layer:1}};
const scene = [ball,box,{...ball,id:"trigger",sensor:{enabled:true}}, {...box,id:"off",enabled:false}];
const pristine = structuredClone(scene);
const ray = {origin,direction:[2,0,0],maxDistance:4};
const first = {id:"a",point:[4,0,0],distance:4};
assert.deepEqual(n.physicsRaycast.query(scene,ray),first);
const all = n.physicsMultiRaycast.query(scene,ray);
assert.deepEqual(all,[first,{...first,id:"z"}]);
assert.deepEqual(n.physicsMultiRaycast.query([...scene].reverse(),ray),all);
assert.equal(n.physicsRaycast.query(scene,{...ray,maxDistance:3}),null);
assert.equal(n.physicsRaycast.query(scene,{...ray,filter:{mask:{bits:1}}}).id,"z");
assert.deepEqual(n.physicsQueryFilter.query(scene,{includeSensors:true,exclude:["z"]}).map(v=>v.id),["a","trigger"]);
assert.equal(n.physicsRaycast.query([ball],{...ray,origin:[0,1,0],maxDistance:5}).distance,5);
assert.equal(n.physicsShapecast.query(scene,{...ray,shape}).distance,3);
assert.equal(n.physicsSweepQuery.query(scene,{origin,end,shape}).distance,3);
assert.equal(n.physicsSweepQuery.query([box],{origin:[0,2.9,1.9],end:[10,2.9,1.9],shape}),null);
assert.equal(n.physicsSweepQuery.query([box],{origin:[0,2.6,0],end:[10,2.6,0],shape}).distance,3.2);
assert.equal(n.physicsVisibilityQuery.query(scene,{origin,end}),false);
assert.equal(n.physicsVisibilityQuery.query(scene,{origin,end:origin}),true);
assert.equal(n.physicsGroundQuery.query(scene,{origin:[5,8,0],maxDistance:10}).distance,6);
assert.equal(n.physicsDistanceQuery.query([],{point:origin}),null);
assert.deepEqual(n.physicsClosestPointQuery.query(scene,{point:origin}),first);
assert.equal(n.physicsPointQuery.query(scene,{point:[4,0,0]}).length,2);
assert.equal(n.physicsOverlapQuery.query(scene,{shape,pose:{position:[3.5,0,0]}}).length,2);
assert.equal(n.physicsRaycast.query([ball],{origin:[5,0,0],direction:origin,maxDistance:0}).distance,0);
const rotated = {...box,pose:{...box.pose,rotation:[0,0,Math.SQRT1_2,Math.SQRT1_2]}};
assert.ok(Math.abs(n.physicsRaycast.query([rotated],ray).distance-3)<1e-12);
for (const invalid of [{direction:origin},{maxDistance:-1},{origin:[0,NaN,0]},{filter:{mask:{bits:-1}}}]) {
  assert.throws(()=>n.physicsRaycast.query(scene,{...ray,...invalid}));
}
assert.throws(()=>n.physicsRaycast.query([ball,ball],ray));
assert.throws(()=>n.physicsRaycast.query([{...ball,shape:{...shape,type:"capsule"}}],ray));
assert.throws(()=>n.physicsShapecast.query(scene,{...ray,shape:box.shape}));
assert.deepEqual(scene,pristine);

// Independent oracle for parallel rays through a grid of sphere chords.
for (let i=-64;i<=64;i++) {
  const y = i/32;
  const hit = n.physicsRaycast.query([ball],{...ray,maxDistance:8,origin:[0,y,0]});
  if (Math.abs(y)>1) assert.equal(hit,null);
  else assert.ok(Math.abs(hit.distance-(5-Math.sqrt(1-y*y)))<1e-12);
}

// Camera-to-player segment. A collider at the exact midpoint must occlude
// along every axis, including oblique rays and reversed endpoints.
for (const end of [[10,0,0],[0,-10,0],[0,0,10],[6,8,0],[30,40,120]]) {
  const obstacle = {...ball,pose:{position:end.map(x=>x/2)}};
  const length = Math.hypot(...end);
  for (const [from,to] of [[origin,end],[end,origin]]) {
    assert.equal(n.physicsVisibilityQuery.query([obstacle],{origin:from,end:to}),false);
    const direction = to.map((x,i)=>x-from[i]);
    const hit = n.physicsRaycast.query([obstacle],{origin:from,direction,maxDistance:length});
    assert.ok(Math.abs(hit.distance-(length/2-1))<1e-10);
    const sweep = n.physicsSweepQuery.query([obstacle],{origin:from,end:to,shape});
    assert.ok(Math.abs(sweep.distance-(length/2-2))<1e-10);
  }
}
