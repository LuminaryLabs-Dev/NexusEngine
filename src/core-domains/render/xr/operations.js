import { check, copy, id, distinct, count, scalar, vector } from "../execution-values.js";
import { cameraRenderBridge } from "../bridge/operations.js";

export function xrRenderDevice({id:key,views,formats},format) {
  check(distinct(formats).includes(id(format)),"Unsupported swapchain format");
  return {id:id(key),views:count(views,1),format};
}
export function xrView(view) {
  const viewport=vector(view.viewport,4);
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
  distinct(result.map(v=>JSON.stringify([v.layer,v.viewport])));
  return result;
}
export function xrCompositor(device,views,images,index,displayTime) {
  check(images[count(index)]==="ready","Image not ready");
  return copy({device:id(device.id),index,displayTime:scalar(displayTime,0),views:xrMultiview(views,device)});
}
