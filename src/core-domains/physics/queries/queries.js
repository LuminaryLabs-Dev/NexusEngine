import { normalizeColliderFilter, normalizeCollisionMask, normalizeSensorCollider } from "../collider/collider-contracts.js";
import { normalizeDetectionShape, normalizeDetectionPose, normalizeDetectionVector as vector,
  requireDetectionBoolean, requireDetectionNumber } from "../detection/detection-contracts.js";
import { addVector, subtractVector, scaleVector, dotVector, inverseRotateVector,
  rotateVector, closestPointOnOrientedBox } from "../detection/detection-math.js";
import { detectNarrowPhase } from "../detection/detection-algorithms.js";

function nonnegative(x) { return requireDetectionNumber(x, "Query size", {minimum:0}); }
function shapeOf(input) {
  const shape = normalizeDetectionShape(input);
  if (shape.type === "sphere" || shape.type === "capsule") {
    if (!nonnegative(shape.radius)) throw new RangeError("Expected positive radius");
    if (shape.type === "capsule" && !nonnegative(shape.halfHeight)) throw new RangeError("Expected positive halfHeight");
  }
  else if (shape.type === "box") vector(shape.halfExtents,"Box half extents").forEach(x => {
    if (x <= 0) throw new RangeError("Invalid box size");
  });
  else throw new RangeError("Unsupported query shape: " + shape.type);
  return shape;
}
function compare(a,b) {
  return a.distance - b.distance || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
function select(scene, {mask, exclude = [], includeSensors = false} = {}) {
  if (!Array.isArray(scene) || !Array.isArray(exclude)) throw new TypeError("Expected colliders and exclusions");
  requireDetectionBoolean(includeSensors,"includeSensors");
  const layers = mask === undefined ? null : normalizeCollisionMask(mask).layers;
  const skip = new Set();
  const seen = new Set();
  const selected = [];
  for (const id of exclude) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("Invalid excluded id");
    skip.add(id.trim());
  }
  for (const entry of scene) {
    if (typeof entry.id !== "string" || !entry.id.trim()) throw new TypeError("Expected collider id");
    const id = entry.id.trim();
    if (seen.has(id)) throw new TypeError("Duplicate collider id: " + id);
    seen.add(id);
    if (skip.has(id) || !requireDetectionBoolean(entry.enabled,"Collider enabled",true)) continue;
    const filter = normalizeColliderFilter(entry.filter);
    if (layers && !layers.includes(filter.layer)) continue;
    const sensor = normalizeSensorCollider(entry.sensor);
    if (!includeSensors && sensor.enabled) continue;
    selected.push({id, filter, sensor, shape:shapeOf(entry.shape), pose:normalizeDetectionPose(entry.pose)});
  }
  return selected;
}
function byId(a,b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }
export function queryFilter(scene, filter) {
  return select(scene,filter).sort(byId);
}

function nearest({id,shape,pose}, origin) {
  const delta = subtractVector(origin,pose.position);
  if (shape.type === "sphere") {
    const length = Math.hypot(...delta);
    const distance = nonnegative(Math.max(0,length - shape.radius));
    const point = distance ? addVector(pose.position,scaleVector(delta,shape.radius/length)) : origin.slice();
    return {id,distance,point};
  }
  const local = inverseRotateVector(delta,pose.rotation);
  if (shape.type === "capsule") {
    // Project onto the local Y spine, then onto the sphere around that point.
    const y = Math.max(-shape.halfHeight,Math.min(local[1],shape.halfHeight));
    const center = addVector(pose.position,rotateVector([0,y,0],pose.rotation));
    return nearest({id,pose:{position:center},shape:{type:"sphere",radius:shape.radius}},origin);
  }
  const distance = nonnegative(Math.hypot(...local.map((x,i) => Math.max(0,Math.abs(x)-shape.halfExtents[i]))));
  return {id,distance,point:distance ? closestPointOnOrientedBox(origin,shape,pose) : origin.slice()};
}
export function closestPointQuery(scene, {point,filter}) {
  const origin = vector(point,"Query point");
  let best = null;
  for (const entry of select(scene,filter)) {
    const hit = nearest(entry,origin);
    if (!best || compare(hit,best)<0) best = hit;
  }
  return best;
}
export function distanceQuery(scene, request) { return closestPointQuery(scene,request)?.distance ?? null; }
export function pointQuery(scene, {point,filter}) {
  const origin = vector(point,"Query point");
  return select(scene,filter).map(entry => nearest(entry,origin)).filter(hit => hit.distance === 0).sort(byId);
}

export function overlapQuery(scene, {shape,pose,filter}) {
  const shapeA = shapeOf(shape), poseA = normalizeDetectionPose(pose);
  const matches = [];
  for (const entry of queryFilter(scene,filter)) {
    const result = shapeA.type === "capsule" || entry.shape.type === "capsule"
      ? capsuleOverlap(shapeA,poseA,entry.shape,entry.pose)
      : detectNarrowPhase({shapeA,poseA,shapeB:entry.shape,poseB:entry.pose});
    if (!result) continue;
    if (result.intersects) matches.push({id:entry.id,result});
    else if (result.status !== "separated") throw new Error("Unresolved overlap: " + result.status);
  }
  return matches;
}

// A capsule is the union of spheres along its axis. The midpoint of
// the forward/backward contact interval supplies an intersecting witness.
// Preserve Detection's A/B order. This is a query, not a solver manifold.
function capsuleOverlap(shapeA,poseA,shapeB,poseB) {
  const reverse = shapeA.type !== "capsule";
  const [cap,pose,target,other] = reverse ? [shapeB,poseB,shapeA,poseA] : [shapeA,poseA,shapeB,poseB];
  const axis = rotateVector([0,1,0],pose.rotation);
  const local = inverseRotateVector(subtractVector(pose.position,other.position),other.rotation);
  const dir = inverseRotateVector(axis,other.rotation);
  const extents = target.type === "box" ? target.halfExtents
    : [0,target.type === "capsule" ? target.halfHeight : 0,0];
  const radius = cap.radius + (target.type === "box" ? 0 : target.radius);
  const contact = sign => firstContact(addVector(local,scaleVector(dir,-sign*cap.halfHeight)),
    scaleVector(dir,sign),2*cap.halfHeight,extents,radius);
  const enter = contact(1);
  if (enter === null) return null;
  const back = contact(-1);
  const center = addVector(pose.position,scaleVector(axis,back === null ? enter-cap.halfHeight : (enter-back)/2));
  const witness = {type:"sphere",id:cap.id,radius:cap.radius};
  let second = target, secondPose = other;
  if (target.type === "capsule") {
    const targetAxis = rotateVector([0,1,0],other.rotation);
    const t = dotVector(subtractVector(center,other.position),targetAxis);
    const y = Math.max(-target.halfHeight,Math.min(t,target.halfHeight));
    second = {type:"sphere",id:target.id,radius:target.radius};
    secondPose = {position:addVector(other.position,scaleVector(targetAxis,y))};
  }
  return detectNarrowPhase(reverse
    ? {shapeA:second,poseA:secondPose,shapeB:witness,poseB:{position:center}}
    : {shapeA:witness,poseA:{position:center},shapeB:second,poseB:secondPose});
}

// Between box face crossings the squared distance to the solid is quadratic.
// Solve each interval in local space. A padded slab alone gives false corner hits.
function firstContact(origin,direction,max,extents,radius) {
  if (!radius) {
    let near = 0, far = max;
    for (let i=0;i<3;i++) {
      if (!direction[i]) {
        if (Math.abs(origin[i]) > extents[i]) return null;
        continue;
      }
      const a = (-extents[i]-origin[i])/direction[i], b = (extents[i]-origin[i])/direction[i];
      near = Math.max(near,Math.min(a,b));
      far = Math.min(far,Math.max(a,b));
      if (far < near) return null;
    }
    return near;
  }
  const cuts = [0,max];
  for (let i=0;i<3;i++) {
    if (!extents[i] || !direction[i]) continue;
    for (const sign of [-1,1]) {
      const t = (sign*extents[i]-origin[i])/direction[i];
      if (t>0 && t<max) cuts.push(t);
    }
  }
  cuts.sort((a,b)=>a-b);
  for (let i=1;i<cuts.length;i++) {
    const start = cuts[i-1], span = cuts[i]-start;
    const initial = addVector(origin,scaleVector(direction,start));
    const offset = initial.map((x,j)=>x-Math.min(extents[j],Math.max(-extents[j],x)));
    if (Math.hypot(...offset)<=radius) return start;
    // A sphere has zero box extents. Its distance changes along every
    // moving axis, even when a component is exactly zero at mid-segment.
    const velocity = direction.map((v,j)=>extents[j]===0 || Math.abs(initial[j]+v*span/2)>extents[j] ? v : 0);
    const a = dotVector(velocity,velocity);
    if (!a) continue;
    const center = -dotVector(velocity,offset)/a;
    if (center < 0) continue;
    const closest = Math.hypot(...addVector(offset,scaleVector(velocity,center)));
    if (closest > radius) continue;
    const time = center-Math.sqrt((radius-closest)*(radius+closest)/a);
    if (time <= span) return start+Math.max(0,time);
  }
  return null;
}
// Solve the sphere directly without allocating slab intervals. The projection
// residual keeps grazing contacts accurate even for long camera rays.
function sphereContact(delta,unit,max,radius) {
  if (Math.hypot(...delta)<=radius) return 0;
  const center = -dotVector(delta,unit);
  if (center<=0 || center>max+radius) return null;
  const miss = Math.hypot(...addVector(delta,scaleVector(unit,center)));
  if (miss>radius) return null;
  const t = center - radius*Math.sqrt((1-miss/radius)*(1+miss/radius));
  return t<=max ? Math.max(0,t) : null;
}

// The closest feature is evaluated in target space. At a box edge
// the lowest axis wins ties for a ray, while a swept ball has a radial normal.
function surfaceAt(point, shape, pose) {
  const p = inverseRotateVector(subtractVector(point, pose.position), pose.rotation);
  const box = shape.type === "box";
  const ext = box ? shape.halfExtents : [0, shape.halfHeight ?? 0, 0];
  const q = p.map((v,i) => Math.min(ext[i], Math.max(-ext[i], v)));
  const delta = subtractVector(p, q);
  const length = Math.hypot(...delta);
  let local;
  if (length > 1e-10) local = scaleVector(delta, 1 / length);
  else {
    const gaps = ext.map((v,i) => v - Math.abs(p[i]));
    const axis = box ? gaps.indexOf(Math.min(...gaps)) : 0;
    local = [0,0,0];
    local[axis] = p[axis] < 0 ? -1 : 1;
    q[axis] = ext[axis] * local[axis];
  }
  const normal = rotateVector(local, pose.rotation);
  const feature = addVector(pose.position, rotateVector(q, pose.rotation));
  return { normal, surfacePoint: box ? feature : addVector(feature, scaleVector(normal, shape.radius)) };
}

function cast(scene,{origin,direction,maxDistance,filter,surface=false},radius,all=false) {
  requireDetectionBoolean(surface,"Include surface");
  const start = vector(origin,"Ray origin"), raw = vector(direction,"Ray direction");
  const max = nonnegative(maxDistance);
  const length = nonnegative(Math.hypot(...raw));
  if (!length && max) throw new RangeError("Expected nonzero direction");
  const unit = raw.map(x=>length ? x/length : 0);
  const hits = all ? [] : null;
  let best = null;
  for (const {id,shape,pose} of select(scene,filter)) {
    const delta = subtractVector(start,pose.position);
    const limit = max;
    const distance = shape.type === "sphere"
      ? sphereContact(delta,unit,limit,nonnegative(radius+shape.radius))
      : firstContact(inverseRotateVector(delta,pose.rotation),inverseRotateVector(unit,pose.rotation),limit,
          shape.type === "box" ? shape.halfExtents : [0,shape.halfHeight,0],
          shape.type === "box" ? radius : nonnegative(radius+shape.radius));
    if (distance === null) continue;
    if (best && (distance > best.distance || (distance === best.distance && id >= best.id))) continue;
    const hit = {id,distance,point:addVector(start,scaleVector(unit,distance))};
    if (surface) Object.assign(hit, surfaceAt(hit.point, shape, pose), {initialContact: distance === 0});
    if (all) hits.push(hit);
    else best = hit;
  }
  return all ? hits.sort(compare) : best;
}
export function multiRaycast(scene,request) { return cast(scene,request,0,true); }
export function raycast(scene,request) { return cast(scene,request,0); }
export function shapecast(scene,request) {
  const shape = shapeOf(request.shape);
  if (shape.type !== "sphere") throw new RangeError("Only sphere casts are supported");
  return cast(scene,request,shape.radius);
}
function segment({origin,end,filter,surface}) {
  const direction = subtractVector(vector(end,"End"),vector(origin,"Origin"));
  return {origin,direction,maxDistance:Math.hypot(...direction),filter,surface};
}
export function sweepQuery(scene,request) { return shapecast(scene,{...segment(request),shape:request.shape}); }
export function visibilityQuery(scene,request) { return !raycast(scene,segment(request)); }
export function groundQuery(scene,request) { return raycast(scene,{...request,direction:[0,-1,0]}); }

// Sweep in each translating collider's frame, then compare normalized hit
// times. A relative distance alone cannot order targets at different speeds.
export function sweepMovingQuery(scene,request,delta,elapsed=0) {
  nonnegative(delta);nonnegative(elapsed);
  const candidates=queryFilter(scene,request.filter);
  const velocities=new Map(scene.map(c=>[c.id,c.velocity??[0,0,0]]));
  let first=null;
  for(const collider of candidates) {
    const velocity=vector(velocities.get(collider.id),"Collider velocity");
    const displacement=scaleVector(velocity,delta);
    const end=subtractVector(request.end,displacement);
    const target={...collider,pose:{...collider.pose,position:addVector(collider.pose.position,scaleVector(velocity,elapsed))}};
    const hit=sweepQuery([target],{...request,filter:undefined,end});
    if(!hit)continue;
    const length=Math.hypot(...subtractVector(end,request.origin)), fraction=length ? hit.distance/length : 0;
    if(first && fraction>=first.fraction)continue;
    const offset=scaleVector(displacement,fraction);
    first={...hit,point:addVector(hit.point,offset),fraction,velocity,
      distance:fraction*Math.hypot(...subtractVector(request.end,request.origin))};
    if(hit.surfacePoint)first.surfacePoint=addVector(hit.surfacePoint,offset);
  }
  return first;
}
