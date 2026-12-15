import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import * as physics from "nexusengine/domains/physics";
import * as render from "nexusengine/domains/render";

const engine = createEngine({ kits: [
  ...physics.createPhysicsContractsDomain(), ...physics.createPhysicsBodyDomain(),
  ...physics.createPhysicsShapeDomain(), ...physics.createPhysicsMaterialDomain(),
  ...physics.createPhysicsColliderDomain(), ...physics.createPhysicsDetectionDomain(),
  ...physics.createPhysicsContactDomain(),
  ...render.createRenderContractsDomain(), ...render.createRenderLifecycleDomain(), ...render.createRenderDeviceDomain(), ...render.createRenderSurfaceDomain(),
  ...render.createRenderResourceDomain(), ...render.createRenderBufferDomain(),
  ...render.createRenderGeometryDomain()
] });
const n = engine.n;
const manifests = [...physics.PHYSICS_CONTACT_KIT_MANIFESTS, ...render.RENDER_GEOMETRY_KIT_MANIFESTS];
assert.equal(manifests.length, 21);
for (const manifest of manifests) {
  const entry = await import("nexusengine" + manifest.source.publicSubpath.slice(1));
  const api = n[manifest.apiName];
  const before = api.getSnapshot();
  engine.installKit(entry[manifest.source.exportName]());
  assert.equal(n[manifest.apiName], api);
  assert.throws(() => api.update({ sequence: 12 }));
  assert.throws(() => api.loadSnapshot({ ...before, id: "foreign" }));
  api.reset();
  api.loadSnapshot(before);
  assert.deepEqual(api.getSnapshot(), before);
}
const pair = { proxyAId:"a", proxyBId:"b", colliderAId:"ca", colliderBId:"cb" };
const hit = physics.detectNarrowPhase({
  shapeA: { id:"a", type:"sphere", radius:1 }, shapeB: { id:"b", type:"sphere", radius:1 },
  poseA: { position:[0,0,0] }, poseB: { position:[1.5,0,0] }
});
const m = n.physicsContactManifold.build(pair, [hit]);
assert.equal(m.points[0].depth, 0.5);
assert.deepEqual(m.points[0].point, [0.75,0,0]);
assert.deepEqual(n.physicsContactPair.normalize(pair), m.pair);
assert.deepEqual(n.physicsContactPoint.midpoint(hit.pointA,hit.pointB), m.points[0].point);
assert.deepEqual(n.physicsContactNormal.normalize([2,0,0]), [1,0,0]);
assert.deepEqual(n.physicsContactImpulse.resolve(hit.normal, 3), [3,0,0]);
assert.throws(() => n.physicsContactNormal.normalize([0,0,0]));
assert.throws(() => n.physicsContactImpulse.resolve(hit.normal, -1));
assert.deepEqual(n.physicsContactPair.normalize(m.pair), m.pair);
assert.throws(() => n.physicsContactPoint.midpoint(Array(3),hit.pointB));
assert.throws(() => n.physicsContactPersistence.diff([], [{...m,points:[{}]}]));
const sensor = n.physicsContactManifold.build(pair, [hit], true);
const diff = n.physicsContactPersistence.diff;
for (const [kind, contact] of [["Contact",m],["Sensor",sensor]]) {
  for (const [phase, events] of [["Enter",diff([],[contact])],["Stay",diff([contact],[contact])],["Exit",diff([contact],[])]]) {
    assert.deepEqual(n["physics"+kind+phase].select(events), [contact]);
  }
}
assert.deepEqual(diff([m],[sensor]).map(e=>e.phase), ["exit","enter"]);
assert.throws(() => diff([], [m,m]));
const mesh = n.renderTerrainGeometry.build({ id:"tile", columns:2, rows:2, heights:[0,1,2,3] });
assert.deepEqual(n.renderGeometryValidation.inspect(mesh), {ok:true, min:[0,0,0], max:[1,3,1], triangles:2});
assert.deepEqual(n.renderMeshResource.create(mesh), mesh);
assert.equal(n.renderIndexLayout.normalize([0,1,65536],65537).format, "uint32");
assert.throws(() => n.renderIndexLayout.normalize([0,1,2],2));
assert.equal(n.renderGeometryValidation.inspect({...mesh,indices:[0,1,9]}).ok,false);
assert.equal(n.renderSubmesh.normalize({count:3, materialId:"land"},6).first,0);
assert.throws(() => n.renderSubmesh.normalize({count:4,materialId:"land"},6));
assert.deepEqual(n.renderMorphTarget.apply([0,1,2],[2,2,2],0.5),[1,2,3]);
assert.deepEqual(n.renderSkinningBuffer.normalize([0,1,0,0],[2,2,0,0],2).weights,[0.5,0.5,0,0]);
assert.throws(() => n.renderSkinningBuffer.normalize([0,1,0,0],[0,0,0,0],2));
assert.equal(n.renderInstanceGeometry.normalize("tile", Array(16).fill(0)).count,1);
const layout = {layoutId:"position", role:"vertex", strideBytes:12, members:[{memberId:"p", shaderLocation:0, format:{components:3}}]};
assert.equal(n.renderVertexLayout.normalize(layout).strideBytes,12);
assert.throws(() => n.renderVertexLayout.normalize({...layout, members:[]}));
console.log("Installed contact transitions and indexed geometry passed.");
const prepared = n.renderMeshResource.prepareUpload(mesh);
assert.deepEqual([...prepared.indices],[0,2,1,1,2,3]);
assert.equal(prepared.vertexBytes,48);
assert.ok(prepared.indices instanceof Uint16Array);
for (const last of [65535,65536]) {
  const upload = n.renderMeshResource.prepareUpload({id:"edge",positions:Array((last+1)*3).fill(0),indices:[0,1,last]});
  assert.equal(upload.indices[2],last);
  assert.equal(upload.indices.byteLength,last===65535?6:12);
}
assert.throws(()=>n.renderMeshResource.prepareUpload({...mesh,positions:mesh.positions.map(()=>1e55)}));

{
  const reverse = {proxyAId:"b", proxyBId:"a", colliderAId:"cb", colliderBId:"ca"};
  assert.throws(()=>diff([], [{...m,pair:{...reverse,key:m.pair.key}}]));
  const raw = {...m,points:[{...m.points[0],normal:[2,0,0]}]};
  const event = diff([], [raw])[0];
  assert.deepEqual(event.manifold.points[0].normal,[1,0,0]);
  event.manifold.points[0].normal[0] = 17;
  assert.deepEqual(raw.points[0].normal,[2,0,0]);
  assert.throws(()=>diff([], [{...m,points:Array(1)}]));
  const points = [m.points[0],{...m.points[0],point:[9,0,0]}];
  assert.deepEqual(diff([], [{...m,points}]),diff([], [{...m,points:[...points].reverse()}]));
  const other = {...sensor,pair:n.physicsContactPair.normalize({...pair,proxyBId:"z",colliderBId:"cz"})};
  assert.deepEqual(diff([other,m],[sensor,other]),diff([m,other],[other,sensor]));
  for (const [a,b] of [[m,sensor],[sensor,m]]) {
    const frames = [[],[a],[a],[b],[b],[]];
    const events = frames.slice(1).flatMap((frame,i)=>diff(frames[i],frame));
    assert.deepEqual(events.map(e=>[e.phase,e.sensor]),
      [a,b].flatMap(x=>["enter","stay","exit"].map(phase=>[phase,x.sensor])));
  }
}
