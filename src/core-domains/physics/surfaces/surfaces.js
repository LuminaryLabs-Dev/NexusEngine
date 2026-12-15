import { normalizeShape } from "../shape/shape-contracts.js";
import { normalizeDetectionVector as vec, requireDetectionNumber as number } from "../detection/detection-contracts.js";
import { crossVector, subtractVector } from "../detection/detection-math.js";
import { contactNormal } from "../contact/contacts.js";
import { groundQuery } from "../queries/queries.js";

const size = x=>number(x,"Nonnegative surface quantity",{minimum:0});
export function groundContact(scene,origin,reach,filter) {
  return groundQuery(scene,{origin,maxDistance:reach,filter});
}
export function slopeContact(normal,maxSlope=Math.PI/4) {
  const n = contactNormal(normal);
  // Preserve small horizontal components when the normalized Y rounds to one.
  const slope = Math.atan2(Math.hypot(n[0],n[2]),n[1]);
  return {normal:n,slope,walkable:slope<=number(maxSlope,"Slope",{minimum:0,maximum:Math.PI/2})+1e-12};
}
export function terrainCollision({height,normal},footHeight,maxSlope) {
  const gap = number(footHeight,"Foot height")-number(height,"Height");
  return {height,gap,penetration:Math.max(0,-gap),...slopeContact([normal.x,normal.y,normal.z],maxSlope)};
}
function triangle(a,b,c,x,z,maxSlope) {
  const u = subtractVector(b,a), v = subtractVector(c,a);
  const cross = crossVector(u,v);
  const det = -cross[1];
  if (!det) return null;
  const s = ((x-a[0])*v[2]-(z-a[2])*v[0])/det;
  const t = (u[0]*(z-a[2])-u[2]*(x-a[0]))/det;
  if (s < -1e-12 || t < -1e-12 || s+t > 1+1e-12) return null;
  const height = number(a[1]+s*u[1]+t*v[1],"Surface height");
  return {height,...slopeContact(cross[1]<0 ? cross.map(x=>-x) : cross,maxSlope)};
}
export function heightfieldCollision(input,x,z,maxSlope) {
  return sampleHeightfield(normalizeShape(input,"heightfield"),x,z,maxSlope);
}

// Capture validated, detached samples once per terrain revision.
export function prepareHeightfield(input) {
  const field = normalizeShape(input,"heightfield");
  return (x,z,maxSlope) => sampleHeightfield(field,x,z,maxSlope);
}

function sampleHeightfield({columns,rows,cellSize:[dx,dz],samples},x,z,maxSlope) {
  number(x,"x");
  number(z,"z");
  // Test physical bounds before division can round the last vertex out of range.
  if (x<0 || z<0 || x>(columns-1)*dx || z>(rows-1)*dz) return null;
  const fx = Math.min(columns-1,x/dx), fz = Math.min(rows-1,z/dz);
  const i = Math.min(columns-2,Math.floor(fx)), j = Math.min(rows-2,Math.floor(fz));
  const at = (a,b)=>[a*dx,samples[b*columns+a],b*dz];
  // Use the same diagonal as Render terrain geometry.
  const left = at(i,j+1), right = at(i+1,j);
  return triangle(at(i,j),left,right,x,z,maxSlope) ?? triangle(right,left,at(i+1,j+1),x,z,maxSlope);
}
export function meshSurfaceContact(input,origin,maxSlope) {
  const {vertices,indices} = normalizeShape(input,"triangle-mesh");
  const [x,y,z] = vec(origin,"Origin");
  let best = null;
  for (let i=0;i<indices.length;i+=3) {
    const hit = triangle(vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]],x,z,maxSlope);
    if (hit && hit.height<=y && (!best || hit.height>best.height)) best = {...hit,triangle:i/3};
  }
  return best;
}
export function waterContact({depth,wave=0},level,bottom,top) {
  const surface = number(level,"Level")+number(wave,"Wave");
  const height = number(top,"Top")-number(bottom,"Bottom");
  if (!(height>0)) throw new RangeError("Invalid body interval");
  const submerged = Math.max(0,Math.min(top,surface)-Math.max(bottom,surface-size(depth)));
  return {surface,submerged,fraction:submerged/height};
}
export function buoyancyQuery(volume,fraction,density=1000,gravity=9.81) {
  const lift = size(volume)*number(fraction,"Fraction",{minimum:0,maximum:1})*size(density)*size(gravity);
  return [0,size(lift),0];
}
export function dragResponse(velocity,{current,drag},fraction,step) {
  const flow = vec([current.x,0,current.y],"Water current");
  const initial = vec(velocity,"Velocity");
  const rate = size(drag)*number(fraction,"Fraction",{minimum:0,maximum:1})*size(step);
  if (!rate) return initial.slice();
  const blend = -Math.expm1(-rate);
  const decay = Math.exp(-rate);
  return initial.map((v,i)=>v===flow[i] ? v : v*decay + flow[i]*blend);
}
export function surfaceClassification(support,water,tolerance=0) {
  const immersed = number(water?.fraction ?? 0,"Fraction",{minimum:0,maximum:1});
  const touching = support!=null && number(support.gap,"Gap")<=size(tolerance);
  if (touching && typeof support.walkable!=="boolean") throw new TypeError("Missing slope decision");
  return {support:touching ? (support.walkable ? "ground" : "steep") : "air",
    water:immersed===1 ? "submerged" : immersed>0 ? "partial" : "dry"};
}
