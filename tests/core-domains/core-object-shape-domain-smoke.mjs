import assert from "node:assert/strict";
import {
  createObjectDomain,
  createReferenceObjectShapeProvider,
  createEngine
} from "../helpers/public-package-surface.mjs";
import { createRockGeometry } from "../fixtures/object-shape-fixtures.mjs";

const provider = createReferenceObjectShapeProvider();
const engine = createEngine({
  kits: createObjectDomain({ shapeProvider: provider })
});

assert.equal(engine.n.ownerOf("n:object:shape"), "object-shape-kit");
assert.equal(engine.objectShape, undefined, "retired root Object Shape alias is not installed");

const object = engine.n.object.register({
  id: "shape-rock",
  objectType: "procedural-rock",
  bounds: { min: [-1.3, -1, -1.2], max: [1.3, 1, 1.2] },
  pivot: [0, 0, 0],
  groundAnchor: [0, -1, 0],
  geometry: { provider: "shape-smoke", descriptorId: "shape-rock:source-shape" },
  material: { provider: "shape-smoke", descriptorId: "shape-rock:material" }
});

const sourceGeometry = createRockGeometry(28, 18);
const source = engine.n.objectShape.registerSource({
  id: "shape-rock:source-shape",
  objectId: object.id,
  objectContentHash: object.contentHash,
  geometry: sourceGeometry
});
assert.ok(source.metrics.triangleCount > 700);
assert.equal(source.metrics.degenerateTriangles, 0);

const reducedJob = await engine.n.objectShape.derive({
  sourceShapeId: source.id,
  profileId: "general-rigid-object",
  targetId: "reduced"
});
assert.equal(reducedJob.state, "ready");
const reduced = engine.n.objectShape.getShape(reducedJob.resultShapeId);
assert.equal(reduced.qualification.status, "approved");
assert.equal(reduced.qualification.id, reducedJob.qualificationId);
assert.equal(engine.n.objectShape.getCandidate(reducedJob.candidateShapeId).state, "candidate");
assert.ok(reduced.metrics.triangleCount < source.metrics.triangleCount);
assert.equal(reduced.metrics.degenerateTriangles, 0);
assert.ok(reduced.metrics.usedVertexCount > 3);
assert.ok(reduced.quality.triangleRatio < 0.8);
assert.ok(reduced.quality.normalizedBoundsDeviation < 0.2);
for (const index of reduced.geometry.indices) {
  assert.ok(index >= 0 && index < reduced.geometry.positions.length / 3);
}
for (const value of reduced.geometry.positions) assert.equal(Number.isFinite(value), true);

const duplicate = await engine.n.objectShape.derive({
  sourceShapeId: source.id,
  profileId: "general-rigid-object",
  targetId: "reduced"
});
assert.equal(duplicate.id, reducedJob.id);
assert.equal(engine.n.objectShape.getSnapshot().shapes[reduced.id].contentHash, reduced.contentHash);
assert.equal(engine.n.objectShape.listQualifications(reducedJob.id).length, 1);

const proxyJob = await engine.n.objectShape.derive({
  sourceShapeId: source.id,
  profileId: "general-rigid-object",
  targetId: "proxy"
});
assert.equal(proxyJob.state, "ready");
const proxy = engine.n.objectShape.getShape(proxyJob.resultShapeId);
assert.equal(proxy.qualification.status, "approved");
assert.ok(proxy.metrics.triangleCount <= reduced.metrics.triangleCount);
assert.equal(proxy.metrics.degenerateTriangles, 0);

const fidelityProfile = engine.n.objectFidelity.registerProfile({
  id: "shape-backed-object",
  forms: [
    { id: "full", fidelity: "full", builderId: "source-form", minimumProjectedSize: 48 },
    {
      id: "reduced",
      fidelity: "reduced",
      builderId: "object-shape-form",
      minimumProjectedSize: 0,
      metadata: {
        shape: {
          sourceShapeId: source.id,
          profileId: "general-rigid-object",
          targetId: "reduced"
        }
      }
    }
  ]
});
const fidelityBuild = await engine.n.objectFidelity.requestBuild({
  objectId: object.id,
  profileId: fidelityProfile.id
});
assert.equal(fidelityBuild.state, "ready");
const packageValue = engine.n.objectFidelity.getActivePackage(object.id);
const reducedForm = engine.n.objectFidelity.getForm(packageValue.forms.reduced);
assert.equal(reducedForm.layers[0].metadata.shapeId, reduced.id);
assert.equal(reducedForm.layers[0].metadata.metrics.triangleCount, reduced.metrics.triangleCount);
assert.equal(reducedForm.layers[0].metadata.qualificationId, reduced.qualification.id);

structuredClone(engine.n.objectShape.getSnapshot());
const snapshot = engine.n.objectShape.getSnapshot();
engine.n.objectShape.reset();
engine.n.objectShape.loadSnapshot(snapshot);
assert.equal(engine.n.objectShape.getShape(reduced.id).contentHash, reduced.contentHash);
assert.equal(engine.n.objectShape.getShape(reduced.id).qualification.status, "approved");

console.log("core object shape input-output smoke ok", {
  sourceTriangles: source.metrics.triangleCount,
  reducedTriangles: reduced.metrics.triangleCount,
  proxyTriangles: proxy.metrics.triangleCount,
  boundsDeviation: reduced.quality.normalizedBoundsDeviation,
  qualification: reduced.qualification.status
});
// Unlocked outer borders must not tear the interface of copied protected faces.
{
 const {createMeshoptimizerShapeProvider}=await import('../../src/core-domains/object/shape/providers/meshoptimizer-shape-provider-kit/index.js');
 const request={source:{geometry:{positions:[0,0,0,1,0,0,0,0,1,1,0,1,1,0,0,2,0,1],indices:[0,1,2,4,3,2,4,5,3],attributes:{}},metadata:{protectedVertices:[0]}},profile:{preserve:{borders:false}},target:{mode:'simplify',ratio:.5,maximumDeviation:.01,options:{}}};
 const before=JSON.stringify(request);let locks=null;
 const module={simplify(){throw Error('Unprotected fallback must not run');},simplifyWithAttributes(ix,p,stride,a,width,weights,mask){locks=Array.from(mask);return [ix,0];}};
 const result=await createMeshoptimizerShapeProvider({MeshoptSimplifier:module}).derive(request,{});
 assert.deepEqual(locks,[1,1,1,0,1,0]);assert.equal(result.metadata.protectedTriangleCount,1);assert.equal(result.metadata.protectedInterfaceVertices,4);assert.equal(JSON.stringify(request),before);
 const explicit=structuredClone(request);explicit.source.metadata.protectedVertices=[1];explicit.target.options.preserveProtectedTriangles=false;
 const explicitBefore=JSON.stringify(explicit),positionOnly=await createMeshoptimizerShapeProvider({MeshoptSimplifier:module}).derive(explicit,{});
 assert.deepEqual(locks,[0,1,0,0,1,0]);assert.equal(positionOnly.metadata.protectedTriangleCount,0);assert.equal(positionOnly.metadata.protectedInterfaceVertices,2);assert.equal(JSON.stringify(explicit),explicitBefore);

 await assert.rejects(createMeshoptimizerShapeProvider({MeshoptSimplifier:{simplify(){return [];}}}).derive(request,{}),/Protected interfaces require/);
}
