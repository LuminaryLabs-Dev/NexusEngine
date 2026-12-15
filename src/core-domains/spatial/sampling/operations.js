import { check, coordinate, fill, integer, number, vector } from "../validation.js";

const limit = 16777216;
function abort(signal) {
  if (signal?.aborted) throw new Error("Spatial sampling cancelled");
}
function batch(expression, points, {signal} = {}) {
  check(Array.isArray(points) && points.length <= limit, "Invalid point collection");
  return points.map(point => { abort(signal); return expression.sample(point); });
}
// X varies fastest. Use global integer indices before scaling to avoid chunk seams.
function grid(expression, shape, {origin, step, index, signal, target} = {}) {
  const d = expression.descriptor.dimensions;
  vector(shape,d,n => integer(n,1,limit));
  const offset = vector(origin ?? fill(d),d,coordinate);
  const stride = vector(typeof step === "number" ? fill(d,step) : step ?? fill(d,1),d);
  const start = vector(index ?? fill(d),d,n => integer(n,-2147483644,2147483644));
  const count = shape.reduce((a,b) => a*b), width = expression.descriptor.output === "scalar" ? 1 : d;
  integer(count*width,1,limit);
  abort(signal);
  const values = target ?? new Float64Array(count*width);
  check(values instanceof Float64Array && values.length === count*width, "Invalid grid output");
  const point = fill(d);
  for (let i = 0; i < count; i++) {
    if ((i & 255) === 0) abort(signal);
    for (let j = 0, n = i; j < d; n = Math.floor(n/shape[j]),j++) {
      point[j] = offset[j] + (start[j] + n%shape[j])*stride[j];
    }
    const value = expression.sample(point);
    if (Array.isArray(value)) values.set(value, i*width);
    else values[i] = value;
  }
  return values;
}
function* stream(expression, chunks, options = {}) {
  for (const {shape, ...chunk} of chunks) {
    abort(options.signal);
    yield grid(expression, shape, {...options, ...chunk, signal: options.signal});
  }
}
function* levels(expression, shape, count, options = {}) {
  integer(count,1,16);
  const step = options.step ?? 1;
  for (let i = 0; i < count; i++) {
    const scale = 2**i;
    yield grid(expression, shape.map(x => Math.ceil(x/scale)), {...options,
      step: Array.isArray(step) ? step.map(x => x*scale) : step*scale});
  }
}
function adaptive(expression, {min, max, tolerance = 0.01, maxDepth = 5, signal} = {}) {
  check(expression.descriptor.dimensions === 2 && expression.descriptor.output === "scalar", "Expected scalar surface");
  vector(min,2); vector(max,2); number(tolerance,0); integer(maxDepth,0,9);
  check(min.every((x,i) => x < max[i]), "Invalid bounds");
  const cache = new Map(), leaves = [];
  let hits = 0;
  function sample(x,y) {
    const key = x + "," + y;
    if (cache.has(key)) { hits++; return cache.get(key); }
    const value = expression.sample(x,y);
    cache.set(key,value);
    return value;
  }
  function visit(x,y,u,v,depth) {
    abort(signal);
    const a = (x+u)/2, b = (y+v)/2, center = sample(a,b);
    const values = [sample(x,y),sample(x,v),sample(u,y),sample(u,v),center];
    if (depth >= maxDepth || Math.max(...values)-Math.min(...values) <= tolerance) {
      leaves.push({min:[x,y],max:[u,v],center}); return;
    }
    visit(x,y,a,b,depth+1); visit(a,y,u,b,depth+1);
    visit(x,b,a,v,depth+1); visit(a,b,u,v,depth+1);
  }
  visit(...min,...max,0);
  return {leaves,hits,evaluations:cache.size};
}
export const sampling = { batch, grid, volume: grid, stream, levels, adaptive,
  interpolate(a,b,t) { return number(a)+(number(b)-a)*number(t,0,1); } };
