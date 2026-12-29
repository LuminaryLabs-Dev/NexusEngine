// Portable reference kernels on linear RGBA. Depth increases away from the viewer.
import { check, scalar, count, vector, distinct, copy } from "../execution-values.js";

export function postprocessGraph(passes) {
  distinct(passes.map(p=>p.id));
  const nodes=new Map(passes.map(p=>[p.id,p])), active=new Set(), done=new Set(), result=[];
  function visit(key) {
    if(done.has(key))return;
    check(nodes.has(key) && !active.has(key),"Missing or cyclic pass");
    active.add(key);
    const pass=nodes.get(key);
    distinct(pass.inputs??[]).forEach(visit);
    active.delete(key);
    done.add(key);
    result.push(copy(pass));
  }
  nodes.forEach(p=>visit(p.id));
  return result;
}
function image(src) {
  const {width,height,data}=src;
  check(data.length===count(width,1)*count(height,1)*4,"Invalid RGBA size");
  for(const x of data)scalar(x);
  return (x,y,c)=>data[(Math.max(0,Math.min(height-1,Math.round(y)))*width+
    Math.max(0,Math.min(width-1,Math.round(x))))*4+c];
}
function filter(src,kernel,channels=3) {
  const read=image(src),{width,height}=src,data=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    for(let c=0;c<channels;c++)data.push(scalar(kernel(read,x,y,c,read(x,y,c),y*width+x)));
    if(channels===3)data.push(read(x,y,3));
  }
  return {width,height,data};
}
function cross(r,x,y,c) {
  return [r(x-1,y,c),r(x+1,y,c),r(x,y-1,c),r(x,y+1,c)];
}
export function toneMap(src,exposure=1) {
  scalar(exposure,0);
  return filter(src,(_r,_x,_y,_c,v)=>1-Math.exp(-Math.max(0,v)*exposure));
}
export function colorGrade(src,gain,offset=[0,0,0]) {
  vector(gain,3);vector(offset,3);
  return filter(src,(_r,_x,_y,c,v)=>Math.max(0,v*gain[c]+offset[c]));
}
export function bloom(src,threshold=1,strength=.25) {
  scalar(threshold,0);scalar(strength,0);
  return filter(src,(r,x,y,c,v)=>v+strength*cross(r,x,y,c).reduce((s,w)=>s+Math.max(0,w-threshold),0)/4);
}
function depthAt(src,depth) {
  const d=vector(depth,src.width*src.height);
  return (x,y)=>d[Math.min(src.height-1,Math.max(0,y))*src.width+Math.min(src.width-1,Math.max(0,x))];
}
export function ambientOcclusion(src,depth,bias=.01,strength=.5) {
  const d=depthAt(src,depth);
  scalar(strength,0,1);scalar(bias,0);
  return filter(src,(_,x,y,c,v)=>v*(1-strength*cross(d,x,y,c).filter(z=>z+bias<d(x,y)).length/4));
}
export function screenSpaceReflection(src,depth,rays,strength=.3) {
  const d=depthAt(src,depth),dir=vector(rays,src.width*src.height*3);
  scalar(strength,0,1);
  return filter(src,(r,x,y,c,v,i)=>{
    const [dx,dy,dz]=dir.slice(i*3,i*3+3);
    for(let t=1;t<=32;t++){
      const u=Math.round(x+t*dx),w=Math.round(y+t*dy);
      if(u<0||w<0||u>=src.width||w>=src.height)break;
      if((u!==x||w!==y) && d(x,y)+dz*t>=d(u,w))return v*(1-strength)+strength*r(u,w,c);
    }
    return v;
  });
}
export function motionBlur(src,velocity) {
  const flow=vector(velocity,src.width*src.height*2);
  return filter(src,(r,x,y,c,v,i)=>{
    let sum=v;
    for(let j=1;j<=4;j++)sum+=r(x-flow[2*i]*j/4,y-flow[2*i+1]*j/4,c);
    return sum/5;
  });
}
export function depthOfField(src,depth,focus,range) {
  const d=depthAt(src,depth);
  scalar(focus);scalar(range,Number.MIN_VALUE);
  return filter(src,(r,x,y,c,v)=>{
    const t=Math.min(1,Math.abs(d(x,y)-focus)/range);
    return v*(1-t)+t*cross(r,x,y,c).reduce((a,b)=>a+b,0)/4;
  });
}
export function temporalUpscale(src,history,weight=.2) {
  const read=image(src);
  scalar(weight,0,1);
  check(history.width>=src.width && history.height>=src.height,"History too small");
  return filter(history,(_,x,y,c,v)=>{
    const current=read((x+.5)*src.width/history.width-.5,(y+.5)*src.height/history.height-.5,c);
    return c===3 ? current : weight*v+(1-weight)*current;
  },4);
}
export function antiAliasing(src,threshold=.1) {
  scalar(threshold,0);
  return filter(src,(r,x,y,c,v)=>{
    const a=cross(r,x,y,c);
    return Math.max(v,...a)-Math.min(v,...a)>threshold ? (4*v+a.reduce((m,n)=>m+n,0))/8 : v;
  });
}
export function postprocessDebug(src,channel) {
  count(channel);check(channel<4,"Invalid channel");
  return filter(src,(r,x,y)=>r(x,y,channel));
}

// ACES fitted display transform, linear sRGB in and out. The Three backend
// already supplies this curve. Portable draws encode it just once, before XR.
export function displayColor(rgb,profile) {
  const {gain,exposure,toneMapping}=profile;
  let values=rgb.map((v,i)=>Math.max(0,v*gain[i]));
  if(toneMapping==="linear")values=values.map(v=>v*exposure);
  if(toneMapping==="aces"){
    const [r,g,b]=values.map(v=>v*exposure/0.6);
    const [x,y,z]=[0.59719*r+0.35458*g+0.04823*b,0.076*r+0.90834*g+0.01566*b,
      0.0284*r+0.13383*g+0.83777*b].map(v=>
        (v*(v+0.0245786)-0.000090537)/(v*(0.983729*v+0.432951)+0.238081));
    values=[1.60475*x-0.53108*y-0.07367*z,-0.10208*x+1.10813*y-0.00605*z,
      -0.00327*x-0.07276*y+1.07602*z];
  }
  return values.map(v=>Math.min(1,Math.max(0,v)));
}
