import { transformProduct, components } from "../geometry/transforms.js";
import { distinct } from "../execution-values.js";
import { stableStringify } from "../../../foundation/stable-values.js";

function distance(x) {
  if (!Number.isFinite(x) || x<0) throw new RangeError("Invalid visibility distance");
  return x;
}
function xyz(v) {
  if (components(v,3).length!==3) throw new TypeError("Expected center");
  return v;
}
export function frustumCulling({center,radius},{projection,view}) {
  xyz(center);
  distance(radius);
  const m = transformProduct(projection,view);
  for (let row=0;row<3;row++) for (const sign of [-1,1]) {
    const a = m[3]+sign*m[row], b = m[7]+sign*m[row+4], c = m[11]+sign*m[row+8];
    const d = m[15]+sign*m[row+12];
    const magnitude = Math.hypot(a,b,c);
    if (!magnitude) throw new RangeError("Degenerate frustum plane");
    if (a*center[0]+b*center[1]+c*center[2]+d < -radius*magnitude) return false;
  }
  return true;
}
function nearest({center,radius},eye) {
  xyz(eye);
  return Math.max(0,Math.hypot(...Array.from(xyz(center),(x,i)=>x-eye[i]))-distance(radius));
}
export function distanceCulling(bounds,eye,maxDistance) { return nearest(bounds,eye)<=distance(maxDistance); }
export function layerCulling(a,b) {
  for (const mask of [a,b]) if (!Number.isInteger(mask) || mask<0 || mask>0xffffffff) throw new RangeError("Invalid layer mask");
  return (a&b)!==0;
}
export function portalCulling(start,links) {
  const edges = new Map();
  for (const {from,to,open} of links) {
    if (typeof from!=="string" || typeof to!=="string" || typeof open!=="boolean") throw new TypeError("Invalid portal");
    if (!edges.has(from)) edges.set(from,[]);
    if (open) edges.get(from).push(to);
  }
  const reached = new Set([start]);
  for (const id of reached) for (const to of edges.get(id) ?? []) reached.add(to);
  return [...reached].sort();
}
export function occlusionCulling(id,view) {
  // Missing evidence is visible. Never borrow a negative result from another eye.
  return !view.occludedIds?.includes(id);
}
export function lodSelection(range,thresholds) {
  distance(range);
  let last = 0, level = 0;
  for (const value of thresholds) {
    if (distance(value)<=last) throw new RangeError("Expected increasing LOD thresholds");
    if (range>=value) level++;
    last = value;
  }
  return level;
}
export function impostorSelection(range,limit) { return distance(range)>=distance(limit); }
export function renderVisibilityQuery(item,views) {
  distinct(views.map(view=>view.id));
  const visibleViews = [];
  let closest = Infinity;
  for (const view of views) {
    if (!layerCulling(item.mask ?? 0xffffffff,view.mask ?? 0xffffffff)) continue;
    if (item.room && view.rooms && !view.rooms.includes(item.room)) continue;
    if (!frustumCulling(item,view) || !occlusionCulling(item.id,view)) continue;
    const eye = view.eye ?? [0,1,2].map(i=>-(view.view[i*4]*view.view[12]+
      view.view[i*4+1]*view.view[13]+view.view[i*4+2]*view.view[14]));
    const range = nearest(item,eye);
    if (item.maxDistance!==undefined && range>distance(item.maxDistance)) continue;
    visibleViews.push(view.id);
    closest = Math.min(closest,range);
  }
  return {visibleViews,lod:visibleViews.length ? lodSelection(closest,item.thresholds ?? []) : null,
    impostor:!!visibleViews.length && item.impostorAt!==undefined && impostorSelection(closest,item.impostorAt)};
}
export function visibilityCache(item,views,previous) {
  const key = stableStringify({item,views});
  return {key,result:previous?.key===key ? structuredClone(previous.result) : renderVisibilityQuery(item,views)};
}

// Prepare once per view. The input is a column-major world-to-clip matrix.
// Positive support outside any plane rejects the entire box. A pass only
// means potentially visible, including boxes containing the camera.
export function prepareBoxFrustum(matrix, { zeroToOne = false } = {}) {
  if (components(matrix,16).length !== 16 || typeof zeroToOne !== "boolean")
    throw new TypeError("Expected one clip matrix and a depth convention");
  const planes = [];
  for (let row=0; row<3; row++) for (const sign of [-1,1]) {
    const depthOnly = zeroToOne && row===2 && sign===1;
    const plane = [0,4,8,12].map(i => (depthOnly ? 0 : matrix[i+3]) + sign*matrix[i+row]);
    if (!plane.every(Number.isFinite)) throw new RangeError("Frustum plane overflow");
    // An infinite far plane can reduce to a nonnegative constant.
    if (!plane[0] && !plane[1] && !plane[2]) {
      if (plane[3] < 0) throw new RangeError("Empty frustum");
      continue;
    }
    planes.push(plane);
  }
  if (!planes.length) throw new RangeError("Degenerate frustum");
  return ({min,max}) => {
    xyz(min);
    xyz(max);
    for (let i=0;i<3;i++) if (min[i]>max[i]) throw new RangeError("Inverted box");
    for (const plane of planes) {
      let support = plane[3], scale = Math.abs(support);
      for (let i=0;i<3;i++) {
        const term = plane[i]*(plane[i]<0 ? min[i] : max[i]);
        support += term;
        scale += Math.abs(term);
      }
      // Allow for float32 conversion by the graphics backend at the boundary.
      if (support < -1e-6*Math.max(1,scale)) return false;
    }
    return true;
  };
}
