import { check, copy, id, distinct, count, scalar, vector } from "../execution-values.js";
import { cameraRenderBridge } from "../bridge/operations.js";

export function xrRenderDevice({id:key,views,formats},format) {
  check(distinct(formats).includes(id(format)),"Unsupported swapchain format");
  return {id:id(key),views:count(views,1),format};
}
export function xrView(view) {
  const v=view.viewport;
  const viewport=vector(v?.width===undefined ? v : [v.x,v.y,v.width,v.height],4);
  viewport.forEach((v,i)=>count(v,i<2?0:1));
  return {...cameraRenderBridge(view),viewport,layer:count(view.layer)};
}
export function xrSwapchain(state,event,index) {
  const images=state.slice();
  const transitions={acquire:["available","acquired"],wait:["acquired","ready"],release:["ready","available"]};
  check(Object.hasOwn(transitions,event),"Unknown swapchain transition");
  const [from,to]=transitions[event];
  check(images[count(index)]===from,"Invalid swapchain transition");
  images[index]=to;
  return images;
}
export function xrFrameTiming(now,predicted,period) {
  return {lead:scalar(predicted,scalar(now,0))-now,next:scalar(predicted+scalar(period,Number.MIN_VALUE))};
}
export function xrFoveation(center,radius,points) {
  const [x,y]=vector(center,2);
  scalar(radius,Number.MIN_VALUE);
  return points.map(p=>{
    const [a,b]=vector(p,2);
    return Math.min(1,Math.hypot(a-x,b-y)/radius);
  });
}
export function xrMultiview(views,device) {
  check(views.length===count(device.views,1),"Missing XR view");
  distinct(views.map(v=>v.id));
  const result=views.map(xrView);
  for(let i=0;i<result.length;i++) {
    const [x,y,w,h]=result[i].viewport;
    for(let j=0;j<i;j++) {
      const [a,b,u,v]=result[j].viewport;
      check(result[i].layer!==result[j].layer || x>=a+u || a>=x+w || y>=b+v || b>=y+h,
        "Overlapping XR views on the same layer");
    }
  }
  return result;
}
export function xrCompositor(device,views,images,index,displayTime) {
  check(images[count(index)]==="ready","Image not ready");
  return copy({device:id(device.id),index,displayTime:scalar(displayTime,0),views:xrMultiview(views,device)});
}

export function createFrameSubmission({frame, displayTime, blendMode = "opaque", views} = {}) {
  check(Array.isArray(views) && views.length === 2, "Stereo submission requires exactly two views");
  check(["opaque", "additive", "alpha-blend"].includes(blendMode), "Invalid XR blend mode");
  return Object.freeze({
    schema: "nexusengine.openxr-frame-submission/1",
    frame: count(frame), displayTime: scalar(displayTime, 0), blendMode,
    views: Object.freeze(Array.from(views, ({pose, fov, swapchainImage}, index) => {
      check(pose && typeof pose === "object" && fov && typeof fov === "object", "Missing XR pose or field of view");
      return Object.freeze({index, pose: copy(pose), fov: copy(fov), swapchainImage: count(swapchainImage)});
    }))
  });
}
