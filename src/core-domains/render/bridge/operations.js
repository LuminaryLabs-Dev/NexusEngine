import { check, count, scalar, id, distinct, vector, copy } from "../execution-values.js";
import { transformProduct } from "../geometry/transforms.js";
import { projectTransforms } from "../../physics/integration/entities.js";
import { frameContext, frameCommand, frameSubmit, frameFence, framePresent } from "../frame/frame.js";

export function objectRenderBridge(bodies) {
  distinct(bodies.map(body => body.id));
  const transforms = projectTransforms(bodies.map(({id,pose,scale}) => {
    check(pose?.position, "Missing body pose");
    return {targetId:id,pose,scale};
  }));
  return bodies.map(({id}) => ({id,...transforms[id]}));
}
export function cameraRenderBridge({id: key,projection,view}) {
  const p = vector(projection,16), v = vector(view,16);
  return {id:id(key),projection:p,view:v,viewProjection:transformProduct(p,v)};
}
export function worldRenderBridge({id:key, origin,objects}) {
  const offset = vector(origin,3);
  return {id:id(key),origin:offset,objects:objectRenderBridge(objects).map(o => ({
    ...o,position:o.position.map((x,i) => scalar(x-offset[i]))
  }))};
}
export function assetRenderBridge(resources, requested) {
  distinct(resources.map(r=>r.id));
  const byId = new Map(resources.map(r=>[r.id,r]));
  return distinct(requested).map(key => {
    const r=byId.get(key);
    check(r?.ready === true, "Unavailable asset: "+key);
    return {id:key,revision:count(r.revision)};
  });
}
export function animationRenderBridge(previous,current,t) {
  scalar(t,0,1);
  const a=objectRenderBridge(previous), b=objectRenderBridge(current);
  const start = new Map(a.map(o=>[o.id,o]));
  check(a.length===b.length,"Topology changed");
  return b.map(o=>{
    const p=start.get(o.id);
    check(p,"Unknown animation target");
    const blend=(a,b)=>a.map((v,i)=>scalar(v*(1-t)+b[i]*t));
    const flip=p.rotation.reduce((s,v,i)=>s+v*o.rotation[i],0)<0;
    const rotation=blend(p.rotation,flip?o.rotation.map(v=>-v):o.rotation);
    const length=Math.hypot(...rotation);
    return {id:o.id,position:blend(p.position,o.position),scale:blend(p.scale,o.scale),
      rotation:rotation.map(v=>v/length)};
  });
}
export function lightingRenderBridge(lights) {
  distinct(lights.map(l=>l.id));
  return lights.map(l=>({...copy(l),radiance:vector(l.color,3).map(c=>scalar(c*scalar(l.intensity,0),0))}));
}
export function skyRenderBridge({direction,color}) {
  const v=vector(direction,3), length=Math.hypot(...v);
  check(length>0,"Missing sun direction");
  return {direction:v.map(x=>x/length),color:vector(color,3)};
}
export function terrainRenderBridge({width,height,heights,spacing}) {
  const samples=vector(heights,count(width,2)*count(height,2));
  scalar(spacing,Number.MIN_VALUE);
  const positions=[],indices=[];
  samples.forEach((y,i)=>{
    const x=i%width,z=Math.floor(i/width);
    positions.push(x*spacing,y,z*spacing);
    if(x && z) indices.push(i-width-1,i-1,i,i-width-1,i,i-width);
  });
  return {positions,indices};
}
export function waterRenderBridge({height,camera}) {
  const [x,y,z]=vector(camera,3);
  return {plane:[0,1,0,-scalar(height)],reflectionPosition:[x,scalar(2*height-y),z],underwater:y<height};
}

// Project one published simulation step. Never retain live objects or host handles.
export function presentationRenderBridge({sequence,stepId,objects,views,passId="scene"},previous=null) {
  distinct(views.map(v=>v.id));
  check(views.length>0,"Missing view");
  const frame=frameContext({frameId:"frame-"+count(sequence),sequence,
    viewIds:views.map(v=>v.id),passIds:[id(passId)]},previous);
  return frameSubmit(frameCommand(frame,{passId,stepId:count(stepId),
    objects:objectRenderBridge(objects),views:views.map(cameraRenderBridge)}));
}

// Synchronous adapters acknowledge command submission, never GPU completion.
export function presentSubmission(submission, acknowledgment) {
  return framePresent(frameFence(submission,acknowledgment));
}
