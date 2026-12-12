import { components } from "../geometry/transforms.js";
import { terrainGeometry } from "../geometry/geometry.js";
import { renderGraph } from "../pipeline/execution.js";

function vec(value) {
  if (components(value,3).length!==3) throw new TypeError("Expected three components");
  return value;
}
function amount(x,maximum=Infinity) {
  if (!Number.isFinite(x) || x<0 || x>maximum) throw new RangeError("Invalid effect parameter");
  return x;
}
function displace(point,axis,weight) {
  vec(axis);
  return vec(Array.from(vec(point),(x,i)=>x+weight*axis[i]));
}
function mix(a,b,t) {
  vec(b);
  amount(t,1);
  return Array.from(vec(a),(x,i)=>x*(1-t)+b[i]*t);
}
export function particleRender(particles,time,acceleration=[0,0,0]) {
  const live = [];
  amount(time);
  for (const {id,position,velocity,birth,lifetime} of particles) {
    const age = time-amount(birth);
    if (!amount(lifetime)) throw new RangeError("Invalid lifetime");
    if (age<0 || age>=lifetime) continue;
    live.push({id,age:age/lifetime,position:displace(displace(position,velocity,age),acceleration,age*age/2)});
  }
  return live;
}
export function trailRender(points,halfWidth) {
  if (points.length<2) throw new RangeError("Trail requires two samples");
  const positions = [], indices = [];
  for (const [i,p] of points.entries()) {
    positions.push(...displace(p,halfWidth,-1),...displace(p,halfWidth,1));
    const k = i*2;
    if (i) indices.push(k-2,k-1,k,k,k-1,k+1);
  }
  return {positions,indices};
}
export function decalRender(local,halfExtents) {
  const extents = vec(halfExtents);
  if (!Array.from(extents).every(x=>x>0)) throw new RangeError("Invalid decal bounds");
  const uvw = Array.from(vec(local),(x,i)=>x/extents[i]);
  return uvw.some(x=>Math.abs(x)>1) ? null : uvw.slice(0,2).map(x=>x/2+0.5);
}
export function billboardRender(center,view,width,height) {
  if (components(view,16).length!==16) throw new RangeError("Invalid view");
  const right = [view[0],view[4],view[8]], up = [view[1],view[5],view[9]];
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>
    displace(displace(center,right,x*amount(width)/2),up,y*amount(height)/2));
}
export function foliageRender(position,wind,phase,weight) {
  return displace(position,wind,Math.sin(phase)*amount(weight,1));
}
export function volumetricRender(extinction,distance) {
  return Math.exp(-amount(extinction)*amount(distance));
}
export function fogRender(color,fog,extinction,distance) {
  return mix(fog,color,volumetricRender(extinction,distance));
}
export function cloudRender(background,frontToBack) {
  let result = Array.from(vec(background));
  for (let i=frontToBack.length-1;i>=0;i--) {
    const {color,extinction,distance} = frontToBack[i];
    result = fogRender(result,color,extinction,distance);
  }
  return result;
}
export function waterRender(transmitted,reflected,cosine,f0=0.02) {
  return mix(transmitted,reflected,amount(f0,1)+(1-f0)*(1-amount(cosine,1))**5);
}
export function terrainRender(grid) {
  const mesh = terrainGeometry(grid);
  const {columns,rows,heights,spacing=1} = grid;
  const normals = [];
  for (let i=0;i<heights.length;i++) {
    const x = i%columns, z = Math.floor(i/columns);
    const a = x>0 ? i-1:i, b = x<columns-1 ? i+1:i;
    const c = z>0 ? i-columns:i, d = z<rows-1 ? i+columns:i;
    const dx = (heights[a]-heights[b])/((b-a)*spacing);
    const dz = (heights[c]-heights[d])/((d-c)/columns*spacing);
    const length = Math.hypot(dx,1,dz);
    normals.push(dx/length,1/length,dz/length);
  }
  return {...mesh,normals};
}

// Ordered source-over draws share a target and never sample from that target.
export function effectGraph(target,effects) {
  const passes = effects.map(({id,kind,data},i)=>({
    id,writes:[target.id],requires:i ? [effects[i-1].id] : [],transparent:true,
    depth:{test:true,write:false},blend:{mode:"alpha"},metadata:{kind,data}
  }));
  const graph = {attachments:[target],passes};
  renderGraph(graph);
  return graph;
}
