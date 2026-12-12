import { normalizeColliderFilter, normalizeCollisionMask, normalizeSensorCollider } from "../collider/collider-contracts.js";
import { normalizeDetectionShape, normalizeDetectionPose, normalizeDetectionVector as vector,
  requireDetectionBoolean, requireDetectionNumber } from "../detection/detection-contracts.js";
import { addVector, subtractVector, scaleVector, dotVector, inverseRotateVector,
  closestPointOnOrientedBox } from "../detection/detection-math.js";
import { detectNarrowPhase } from "../detection/detection-algorithms.js";

function nonnegative(x) { return requireDetectionNumber(x, "Query size", {minimum:0}); }
function shapeOf(input) {
  const shape = normalizeDetectionShape(input);
  if (shape.type === "sphere") nonnegative(shape.radius);
  else if (shape.type === "box") vector(shape.halfExtents,"Box half extents").forEach(x => {
    if (x <= 0) throw new RangeError("Invalid box size");
  });
  else throw new RangeError("Unsupported query shape: " + shape.type);
  return shape;
}
function compare(a,b) {
  return a.distance - b.distance || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
export function queryFilter(scene, {mask, exclude = [], includeSensors = false} = {}) {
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
  return selected.sort((a,b) => a.id < b.id ? -1 : 1);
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
  const distance = nonnegative(Math.hypot(...local.map((x,i) => Math.max(0,Math.abs(x)-shape.halfExtents[i]))));
  return {id,distance,point:distance ? closestPointOnOrientedBox(origin,shape,pose) : origin.slice()};
}
function distances(scene, {point,filter}) {
  const origin = vector(point,"Query point");
  return queryFilter(scene,filter).map(entry => nearest(entry,origin)).sort(compare);
}
export function closestPointQuery(scene, request) { return distances(scene,request)[0] ?? null; }
export function distanceQuery(scene, request) { return closestPointQuery(scene,request)?.distance ?? null; }
export function pointQuery(scene, request) { return distances(scene,request).filter(hit => hit.distance === 0); }

export function overlapQuery(scene, {shape,pose,filter}) {
  const shapeA = shapeOf(shape), poseA = normalizeDetectionPose(pose);
  const matches = [];
  for (const entry of queryFilter(scene,filter)) {
    const result = detectNarrowPhase({shapeA,poseA,shapeB:entry.shape,poseB:entry.pose});
    if (result.intersects) matches.push({id:entry.id,result});
    else if (result.status !== "separated") throw new Error("Unresolved overlap: " + result.status);
  }
  return matches;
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
function cast(scene,{origin,direction,maxDistance,filter},radius) {
  const start = vector(origin,"Ray origin"), raw = vector(direction,"Ray direction");
  const max = nonnegative(maxDistance);
  const length = nonnegative(Math.hypot(...raw));
  if (!length && max) throw new RangeError("Expected nonzero direction");
  const unit = raw.map(x=>length ? x/length : 0);
  const hits = [];
  for (const {id,shape,pose} of queryFilter(scene,filter)) {
    const sphere = shape.type === "sphere";
    const delta = subtractVector(start,pose.position);
    const distance = firstContact(sphere ? delta : inverseRotateVector(delta,pose.rotation),
      sphere ? unit : inverseRotateVector(unit,pose.rotation),max,
      sphere ? [0,0,0] : shape.halfExtents,sphere ? nonnegative(radius+shape.radius) : radius);
    if (distance !== null) hits.push({id,distance,point:addVector(start,scaleVector(unit,distance))});
  }
  return hits.sort(compare);
}
export function multiRaycast(scene,request) { return cast(scene,request,0); }
export function raycast(scene,request) { return multiRaycast(scene,request)[0] ?? null; }
export function shapecast(scene,request) {
  const shape = shapeOf(request.shape);
  if (shape.type !== "sphere") throw new RangeError("Only sphere casts are supported");
  return cast(scene,request,shape.radius)[0] ?? null;
}
function segment({origin,end,filter}) {
  const direction = subtractVector(vector(end,"End"),vector(origin,"Origin"));
  return {origin,direction,maxDistance:Math.hypot(...direction),filter};
}
export function sweepQuery(scene,request) { return shapecast(scene,{...segment(request),shape:request.shape}); }
export function visibilityQuery(scene,request) { return !raycast(scene,segment(request)); }
export function groundQuery(scene,request) { return raycast(scene,{...request,direction:[0,-1,0]}); }
