import assert from "node:assert/strict";
import { createEngine } from "nexusengine";
import { createRenderContractsDomain, xrMultiview } from "nexusengine/domains/render";
import { createCameraExecutionDomain, buildCameraFrame } from "nexusengine/domains/camera";
const {n} = createEngine({kits:[...createRenderContractsDomain(),...createCameraExecutionDomain({
  multiview:{initialRecord:{views:["left","right"],layout:"side-by-side"}},
  viewport:{initialRecord:{width:801,height:300}},
  projection:{initialRecord:{near:1,far:10,fov:Math.PI/2}},
  reprojection:{initialRecord:{mode:"velocity"}}
})]});
const before = n.renderCameraView.getSnapshot();
const [left,right] = buildCameraFrame(n);
assert.equal(left.viewport.width,400);
assert.equal(right.viewport.x,400);
assert.equal(right.viewport.width,401);
assert.equal(left.view[12],0.032);
assert.equal(right.view[12],-0.032);
for (const frame of [left,right]) {
  const p = frame.projection;
  assert.ok(Math.abs(p[0]*frame.view[12]-p[8])<1e-12);
  assert.ok(Math.abs(-p[10]+p[14]+1)<1e-12);
  assert.equal(frame.reprojection.mode,"velocity");
}
assert.equal(buildCameraFrame(n,{reset:true})[0].reprojection,null);
n.renderCameraViewport.update({operationId:"resize",patch:{width:1000}});
n.renderCameraJitter.update({operationId:"jitter",patch:{frequency:1,amplitude:1}});
const next = buildCameraFrame(n,{time:0.25});
assert.equal(next[1].viewport.width,500);
assert.ok(Math.abs(next[0].projection[8]-left.projection[8]+0.004)<1e-12);
assert.deepEqual(n.renderCameraView.getSnapshot(),before);
assert.equal(n.renderCameraReprojection.getRecord().mode,"velocity");

assert.deepEqual(xrMultiview([left,right],{views:2}).map(v=>[v.layer,...v.viewport]),
  [[0,0,0,400,300],[0,400,0,401,300]]);
n.renderMultiviewCamera.update({operationId:"layers",patch:{layout:"array",viewMask:2}});
assert.equal(xrMultiview(buildCameraFrame(n),{views:1})[0].layer,1);
