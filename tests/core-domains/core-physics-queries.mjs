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

// The spine of a capsule runs along local Y. Test its barrel, endcaps,
// rotated axis, and the degenerate intervals at exact contact.
const capsule = {type:"capsule",id:"pilot",halfHeight:2,radius:1};
const pilot = {...ball,shape:capsule};
assert.deepEqual(n.physicsRaycast.query([pilot],ray),{...first,id:"z"});
assert.equal(n.physicsGroundQuery.query([pilot],{origin:[5,10,0],maxDistance:7}).distance,7);
assert.equal(n.physicsSweepQuery.query([pilot],{origin,end,shape}).distance,3);
assert.equal(n.physicsVisibilityQuery.query([pilot],{origin:[0,3,0],end:[10,3,0]}),false);
assert.equal(n.physicsPointQuery.query([pilot],{point:[5,3,0]}).length,1);
assert.deepEqual(n.physicsClosestPointQuery.query([pilot],{point:[5,6,0]}),{id:"z",distance:3,point:[5,3,0]});
assert.ok(Math.abs(n.physicsRaycast.query([{...pilot,pose:rotated.pose}],ray).distance-2)<1e-12);
for (const other of [shape,box.shape,capsule]) {
  for (const x of [0,1,2,2.01]) {
    const pose = {position:[5+x,0,0]};
    const count = x<=2 ? 1 : 0;
    assert.equal(n.physicsOverlapQuery.query([pilot],{shape:other,pose}).length,count);
    assert.equal(n.physicsOverlapQuery.query([{id:"target",shape:other,pose}],{shape:capsule,pose:pilot.pose}).length,count);
  }
}

// Exercise the actual composition provider through public MCP discovery.
// This host permits inspection only. No installation or writes via MCP.
const {createCompositionDomain,createCompositionMcpProvider} = await import("nexusengine/domains/composition");
const {createMcpDomain} = await import("nexusengine/domains/mcp");
const control = createEngine({kits:[...createCompositionDomain(),...createMcpDomain()]});
const deny = () => { throw Error("Discovery attempted a write"); };
control.n.mcp.registerProvider(createCompositionMcpProvider({
  composition:control.n.composition,
  host:{captureSnapshot:deny,restoreSnapshot:deny,preflight:deny,apply:deny}
}));
const discover = async (tool,args) => (await control.n.mcp.callTool(tool,args)).structuredContent;
const listed = (await discover("kits_list",{domainId:"physics-queries-domain"})).kits;
const manifests = p.PHYSICS_QUERIES_KIT_MANIFESTS;
assert.deepEqual(listed.map(k=>k.id).sort(),manifests.map(k=>k.id).sort());
const cases = {
  physicsRaycast:[ray,first,null],
  physicsMultiRaycast:[ray,all,[]],
  physicsShapecast:[{...ray,shape},{id:"a",distance:3,point:[3,0,0]},null],
  physicsSweepQuery:[{origin,end,shape},{id:"a",distance:3,point:[3,0,0]},null],
  physicsOverlapQuery:[{shape,pose:ball.pose},["a","z"],[],rows=>rows.map(r=>r.id)],
  physicsPointQuery:[{point:ball.pose.position},["a","z"],[],rows=>rows.map(r=>r.id)],
  physicsClosestPointQuery:[{point:origin},first,null],
  physicsDistanceQuery:[{point:origin},4,null],
  physicsVisibilityQuery:[{origin,end},false,true],
  physicsGroundQuery:[{origin:[5,8,0],maxDistance:10},{id:"a",point:[5,2,0],distance:6},null],
  physicsQueryFilter:[{},["a","z"],[],rows=>rows.map(r=>r.id)]
};
for (const m of manifests) {
  const {apiName:name,source,id} = m;
  const [request,expected,empty,project=x=>x] = cases[name];
  assert.equal(m.domainPath,"n:physics:queries");
  assert.equal(m.parentDomainPath,"n:physics");
  assert.ok(m.provides.includes("physics:"+id.slice(0,-4)));
  assert.deepEqual(m.requires,["n:physics","physics:narrow-phase","physics:collider-registry"]);
  const {explanation} = await discover("kit_explain",{id});
  for (const token of m.requires) assert.ok(explanation.dependencies.some(d=>d.token===token),token);
  const factory = (await import("nexusengine"+source.publicSubpath.slice(1)))[source.exportName];
  assert.equal(factory,p[source.exportName]);
  assert.throws(()=>createEngine({kits:[factory()]}),/missing token/);
  const fresh = createEngine({kits:["Contracts","Body","Shape","Material","Collider","Detection"]
    .flatMap(key=>p["createPhysics"+key+"Domain"]()).concat(factory())});
  const api = fresh.n[name];
  const before = api.getSnapshot(), saved = structuredClone(request);
  assert.equal(api.getContract().id,id);
  assert.deepEqual(project(api.query(scene,request)),expected);
  assert.deepEqual(project(api.query([],request)),empty);
  assert.throws(()=>api.query([ball,ball],request),/Duplicate/);
  assert.throws(()=>api.query(scene,name==="physicsQueryFilter"?{includeSensors:1}:{...request,filter:{includeSensors:1}}),/boolean/);
  assert.throws(()=>api.loadSnapshot({...before,version:"corrupt"}));
  assert.throws(()=>api.applyCommand({}));
  assert.deepEqual(api.getSnapshot(),before);
  assert.throws(()=>fresh.installKit(factory({probe:"changed"})),/different content/);
  for (let pass=0;pass<2;pass++) {
    api.reset();
    api.loadSnapshot(JSON.parse(JSON.stringify(before)));
    assert.deepEqual(api.getSnapshot(),before);
  }
  fresh.installKit(factory());
  assert.equal(fresh.n[name],api);
  assert.deepEqual(api.query([...scene].reverse(),request),n[name].query(scene,request));
  assert.deepEqual(request,saved);
  assert.deepEqual(scene,pristine);
  console.log(id,"passed public factory, ownership, behavior, replay, failures, isolation and MCP discovery");
}

// Resolve a real installation exclusively through the public package.
// Record a repeatable apply receipt, including the spatial input service.
const {createCompositionApplyController,validateCompositionTree} = await import("nexusengine/domains/composition");
const composition=control.n.composition;
let installed, applies=0;
const controller=createCompositionApplyController({composition,host:{
  captureSnapshot:()=>installed,
  restoreSnapshot:s=>{installed=s;},
  async preflight({kits}) {
    const staged = new Map();
    for (const {kitId,source} of kits) {
      assert.ok(source.subpath.startsWith("./domains/"));
      const entry = await import("nexusengine"+source.subpath.slice(1));
      const make = entry[source.exportName];
      assert.equal(typeof make,"function",kitId);
      staged.set(kitId,make);
    }
    return {ok:true,staged,resolvedKits:kits.map(({kitId,source})=>({
      kitId,executableFingerprint:source.subpath+"#"+source.exportName
    }))};
  },
  apply({prepared,staged}) {
    installed=createEngine({kits:prepared.kits.map(k=>staged.get(k.kitId)(k.config))});
    applies++;
    return {ok:true,result:{kits:prepared.kits.map(k=>k.kitId)}};
  }
}});
const selection={kits:[...manifests.map(m=>m.id),"spatial-transform-math-kit"]};
const plan=await controller.prepare(selection);
const approval={expectedPlanId:plan.planId};
const receipt=await controller.apply(selection,approval);
assert.equal(receipt.status,"applied");
assert.deepEqual(await controller.apply(selection,approval),receipt);
assert.equal(applies,1);
const spatial=installed.n.transformMath;
const mid=spatial.midpoint(spatial.vec3(0,0,0),spatial.vec3(10,0,0));
const positioned=scene.map(o=>({...o,pose:{position:[mid.x,mid.y,mid.z]}}));
for (const {id,apiName,provides} of manifests) {
  const [request,expected,,project=x=>x]=cases[apiName];
  assert.deepEqual(project(installed.n[apiName].query(positioned,request)),expected);
  for(const dep of ["narrow-phase-kit","collider-registry-kit"]) {
    assert.ok(receipt.installOrder.indexOf(dep)>=0&&receipt.installOrder.indexOf(dep)<receipt.installOrder.indexOf(id));
  }
  for(const token of provides) assert.ok(composition.registry.findProviders(token).some(k=>k.id===id));
  const node={kind:"kit",registryId:id,id:"query",parentNodeId:"root"};
  const root={kind:"domain",registryId:"physics-queries-domain",id:"root"};
  for (const [code,nodes] of [
    ["duplicate-kit-placement",[root,node,{...node,id:"other"}]],
    ["node-cycle",[root,{...node,parentNodeId:"other"},{...node,id:"other",parentNodeId:"query"}]]
  ]) {
    const report=validateCompositionTree({nodes},composition.registry);
    assert.ok(!report.ok&&report.errors.some(e=>e.code===code),JSON.stringify(report.errors));
  }
}
console.log("Query composition",receipt.planId,receipt.installOrder.length,"ordered Kits, one apply, replay, cycles and collisions passed");

// Independent oracle for rotated capsules. Minimize distance to a finite
// line segment, then bisect the entering half of the convex distance curve.
let seed = 714;
const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
const sampleVector = () => Array.from({length:3},()=>10*random()-5);
let contacts = 0;
for (let i=0;i<10000;i++) {
  const from = sampleVector(), to = sampleVector();
  const direction = to.map((x,k)=>x-from[k]), length = Math.hypot(...direction);
  const angle = random()*6.28, x = -Math.sin(angle), y = Math.cos(angle);
  const halfHeight = random()*2+.05, radius = .01+random(), padding = i%2 ? 0 : .3;
  const target = {id:"target",shape:{...capsule,halfHeight,radius},
    pose:{rotation:[0,0,Math.sin(angle/2),Math.cos(angle/2)]}};
  const hit = padding
    ? n.physicsSweepQuery.query([target],{origin:from,end:to,shape:{...shape,radius:padding}})
    : n.physicsRaycast.query([target],{origin:from,direction,maxDistance:length});
  function distance(t) {
    const [u,v,w] = from.map((p,j)=>p+t*direction[j]);
    const s = Math.min(halfHeight,Math.max(-halfHeight,u*x+v*y));
    return Math.hypot(u-s*x,v-s*y,w)-radius-padding;
  }
  let lo = 0, hi = 1;
  for (let j=0;j<65;j++) {
    const a = (2*lo+hi)/3, b = (lo+2*hi)/3;
    if (distance(a)<distance(b)) hi=b;
    else lo=a;
  }
  if (distance(lo)>0) {
    assert.equal(hit,null,"false positive at "+i);
    continue;
  }
  contacts++;
  hi=lo;
  lo=0;
  for (let j=0;j<52;j++) {
    const mid = (hi+lo)/2;
    if (distance(mid)>0) lo=mid;
    else hi=mid;
  }
  assert.ok(hit && Math.abs(hit.distance-length*hi)<1e-8,"wrong entry at "+i);
}
assert.equal(contacts,847);
console.log("10000 rotated capsule casts matched the independent oracle, including",contacts,"contacts");

{
  const {groundQuery, sweepQuery, multiRaycast} = await import("nexusengine/domains/physics/queries");
  const ramp = {...box, pose:{position:[0,0,0],rotation:[0,0,Math.sin(.2),Math.cos(.2)]}};
  const probe = {origin:[0,6,0],maxDistance:12,surface:true};
  const floor = groundQuery([ramp],probe);
  assert.ok(Math.abs(floor.normal[1]-Math.cos(.4)) < 1e-9);
  assert.ok(Math.abs(floor.normal[0]+Math.sin(.4)) < 1e-9);
  const deck = {...box,id:"deck",pose:{position:[0,3,0]}};
  const hits = multiRaycast([ramp,deck],{...probe,direction:[0,-1,0]});
  assert.deepEqual(hits.map(h=>h.id),["deck","a"]);
  for (const target of [box,ball,{...ball,shape:{...shape,type:"capsule",halfHeight:2}}]) {
    const contact = sweepQuery([target],{origin,end,shape,surface:true});
    assert.deepEqual(contact.point,[3,0,0]);
    assert.deepEqual(contact.surfacePoint,[4,0,0]);
    assert.equal(contact.normal[0],-1);
    assert.equal(contact.initialContact,false);
    assert.equal(sweepQuery([target],{origin:[5,0,0],end,shape,surface:true}).initialContact,true);
  }
  assert.throws(()=>groundQuery([box],{...probe,surface:"yes"}));
}
