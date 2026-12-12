import { skinningBuffer, morphTarget } from "../geometry/geometry.js";
import { transformProduct, components } from "../geometry/transforms.js";

export function poseUpload(matrices) {
  const data = new Float32Array(components(matrices,16));
  for (let i=0;i<data.length;i+=16) {
    if (data[i+3]!==0 || data[i+7]!==0 || data[i+11]!==0 || data[i+15]!==1)
      throw new TypeError("Joint matrices must be affine");
  }
  return components(data,16);
}
export function skeletalBuffer(world,inverseBind) {
  const a = poseUpload(world), b = poseUpload(inverseBind);
  if (a.length!==b.length) throw new RangeError("Joint count mismatch");
  for (let i=0;i<a.length;i+=16) a.set(transformProduct(a.subarray(i,i+16),b.subarray(i,i+16)),i);
  return components(a,16);
}
export function gpuAnimation(palette,joints,weights) {
  const matrices = poseUpload(palette);
  const attributes = skinningBuffer(joints,weights,matrices.length/16);
  if (matrices.length/16>65536) throw new RangeError("Too many joints for uint16");
  return {matrices,joints:new Uint16Array(attributes.joints),weights:new Float32Array(attributes.weights)};
}
export function skinningRender(positions,palette,joints,weights) {
  const data = gpuAnimation(palette,joints,weights);
  const output = new Float32Array(components(positions,3).length);
  if (output.length/3!==data.joints.length/4) throw new RangeError("Vertex influence count mismatch");
  for (let i=0;i<output.length;i+=3) {
    for (let row=0;row<3;row++) {
      let sum = 0;
      for (let k=0;k<4;k++) {
        const index = i/3*4+k, j = data.joints[index]*16+row, m = data.matrices;
        sum += data.weights[index]*(m[j]*positions[i]+m[j+4]*positions[i+1]+m[j+8]*positions[i+2]+m[j+12]);
      }
      output[i+row] = sum;
    }
  }
  return components(output,3);
}
export function morphRender(positions,targets=[]) {
  let data = Array.from(components(positions,3));
  for (const {deltas,weight} of targets) data = morphTarget(data,deltas,weight);
  return data;
}
export function blendRender(a,b,t) {
  if (!Number.isFinite(t) || t<0 || t>1 || components(a,3).length!==components(b,3).length)
    throw new RangeError("Invalid pose blend");
  return components(Array.from(a,(v,i)=>v*(1-t)+b[i]*t),3);
}
export function animationCulling(visibleViews) {
  if (!Array.isArray(visibleViews)) throw new TypeError("Expected visible view IDs");
  return {updatePose:visibleViews.length>0,upload:visibleViews.length>0};
}
export function animationRenderState({time,visibleViews,positions,targets,world,inverseBind,joints,weights}) {
  if (!Number.isFinite(time)) throw new TypeError("Invalid animation time");
  if (!animationCulling(visibleViews).updatePose) return {time,positions:null};
  return {time,positions:skinningRender(morphRender(positions,targets),skeletalBuffer(world,inverseBind),joints,weights)};
}
