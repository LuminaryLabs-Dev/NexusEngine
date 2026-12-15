import {add,check,dot,fill,number,only,positive,unit,vector} from "../validation.js";

function segment(p, a, b) {
  const dir = add(b,a,-1), rel = add(p,a,-1);
  const t = Math.max(0,Math.min(1,dot(rel,dir)/(dot(dir,dir)||1)));
  return Math.hypot(...add(rel,dir,-t));
}
function polygon(p, vertices) {
  let result = Infinity, inside = false;
  for (let j = 0; j < vertices.length; j++) {
    const a = vertices[j], b = vertices[(j+1)%vertices.length];
    result = Math.min(result,segment(p,a,b));
    if ((a[1]>p[1]) !== (b[1]>p[1]) && p[0] < a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])) inside = !inside;
  }
  return inside ? -result : result;
}
const primitives = {
  circle:[2], sphere:[3], rectangle:[2], roundedRectangle:[2], box:[3], roundedBox:[3],
  segment:[2,3], capsule:[2,3], polygon:[2], cylinder:[3], torus:[3], cone:[3], plane:[3]
};
function primitive(kind,dimensions) {
  return {dimensions,compile(d,p) {
    const {center = fill(d),radius = 1,halfSize = fill(d,1),height = 2,minorRadius = 0.25,
      normal = [0,1,0],offset = 0,a = fill(d),b = [1,...fill(d-1)], vertices} = p;
    const parameters = {center:vector(center,d)};
    let distance = "exact-signed", evaluate, cost = 1;
    switch (kind) {
      case "circle": case "sphere":
        parameters.radius = positive(radius);
        evaluate = q => Math.hypot(...q) - radius;
        break;
      case "rectangle": case "box": case "roundedBox": case "roundedRectangle": {
        parameters.halfSize = vector(halfSize,d,positive);
        const r = kind.startsWith("rounded") ? number(p.radius ?? 0.1,0,Math.min(...halfSize)) : 0;
        if (kind.startsWith("rounded")) parameters.radius = r;
        evaluate = q => {
          const delta = q.map((x,i) => Math.abs(x)-halfSize[i]+r);
          return Math.hypot(...delta.map(x=>Math.max(0,x))) + Math.min(0,Math.max(...delta))-r;
        };
        break;
      }
      case "segment": case "capsule":
        parameters.a = vector(a,d); parameters.b = vector(b,d);
        if (kind === "capsule") parameters.radius = positive(radius);
        else distance = "exact-unsigned";
        evaluate = q => segment(q,a,b) - (kind === "capsule" ? radius : 0);
        break;
      case "polygon":
        check(Array.isArray(vertices) && vertices.length >= 3 && vertices.length <= 256, "Invalid polygon");
        parameters.vertices = vertices.map(v => vector(v,2)); cost = vertices.length;
        evaluate = q => polygon(q,vertices);
        break;
      case "plane": {
        check(Math.hypot(...vector(normal,d)) > 0, "Zero plane normal");
        Object.assign(parameters,{normal,offset:number(offset)});
        const axis = unit(normal);
        evaluate = q => dot(q,axis)-offset;
        break;
      }
      case "torus":
        Object.assign(parameters,{radius:positive(radius),minorRadius:positive(minorRadius)});
        check(minorRadius <= radius, "Self-intersecting torus");
        evaluate = ([x,y,z]) => Math.hypot(Math.hypot(x,z)-radius,y)-minorRadius;
        break;
      case "cone": case "cylinder": {
        Object.assign(parameters,{radius:positive(radius),height:positive(height)});
        const h = height/2;
        evaluate = ([x,y,z]) => {
          const radial = Math.hypot(x,z);
          if (kind === "cone") {
            const q = [radial,y];
            const edge = Math.min(segment(q,[0,-h],[radius,-h]),segment(q,[radius,-h],[0,h]));
            return y >= -h && radial <= radius*(h-y)/height ? -edge : edge;
          }
          const u = radial-radius,v = Math.abs(y)-h;
          return Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v));
        };
        break;
      }
    }
    only(p,Object.keys(parameters));
    return {parameters,distance,cost,evaluate:point => evaluate(add(point,center,-1))};
  }};
}
function combine(kind) {
  const unsigned = kind === "unsigned", smooth = kind.startsWith("smooth");
  const inputs = unsigned ? {source:"scalar"} : {source:"scalar",other:"scalar"};
  return {dimensions:[2,3],inputs,compile(d,p,{source,other}) {
    only(p, smooth ? ["smoothing"] : []);
    check(source.distance && (unsigned || other.distance), "Distance sources required");
    if (!unsigned) check(![source,other].some(x=>x.distance.includes("unsigned")), "Signed operands required");
    const {smoothing = 0.1} = p;
    const approximate = [source,other].some(x=>x?.distance?.startsWith("approximate"));
    const distance = unsigned ? (source.distance.startsWith("exact") ? "exact-unsigned" :
      approximate ? "approximate-unsigned" : "conservative-unsigned") : smooth || approximate ? "approximate" : "conservative";
    const union = kind.toLowerCase().endsWith("union"), subtract = kind.toLowerCase().endsWith("subtraction");
    return {parameters:smooth ? {smoothing:positive(smoothing)} : {}, distance, evaluate(point,salt) {
      const a = source.evaluate(point,salt);
      if (unsigned) return Math.abs(a);
      const b = other.evaluate(point,salt)*(subtract?-1:1);
      const h = smooth ? Math.max(smoothing-Math.abs(a-b),0)**2/(4*smoothing) : 0;
      return union ? Math.min(a,b)-h : Math.max(a,b)+h;
    }};
  }};
}
export const distanceOperations = Object.fromEntries([
  ...Object.entries(primitives).map(([name,dims]) => [name,primitive(name,dims)]),
  ...["unsigned","union","intersection","subtraction","smoothUnion","smoothIntersection","smoothSubtraction"].map(k=>[k,combine(k)])
]);
