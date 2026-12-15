import {check, coordinate, fill, integer, number, only, positive, vector} from "../validation.js";

// Every multiply wraps at 32 bits. Shader adapters use the same unsigned operations.
function mix32(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
export function latticeHash(cell, seed, period) {
  let h = seed ^ 0x9e3779b9;
  for (let i = 0; i < cell.length; i++) {
    const value = period ? ((cell[i] % period[i]) + period[i]) % period[i] : cell[i];
    h = mix32(h ^ value);
  }
  return h >>> 0;
}
const fade = x => x*x*x*(x*(x*6-15)+10);
function gradient(h, v, classic) {
  const d = v.length;
  if (!classic || d === 1) {
    let value = 0;
    for (let j = 0; j < d; j++) value += (h >>> j) & 1 ? -v[j] : v[j];
    return value / Math.sqrt(d);
  }
  if (d === 2) {
    const a = (h & 1) ? -v[0] : v[0], b = (h & 2) ? -v[1] : v[1];
    return h & 4 ? (a + b) * Math.SQRT1_2 : (h & 2 ? a : (h & 1 ? -b : b));
  }
  if (d === 3) {
    const k = h & 15, a = k < 8 ? v[0] : v[1], b = k < 4 ? v[1] : k === 12 || k === 14 ? v[0] : v[2];
    return ((k & 1 ? -a : a) + (k & 2 ? -b : b)) * Math.SQRT1_2;
  }
  let sum = 0;
  for (let j = 0; j < 4; j++) if (j !== (h & 3)) sum += (h >>> (j+2)) & 1 ? -v[j] : v[j];
  return sum / Math.sqrt(3);
}
function lattice(p, seed, kind, period) {
  const d = p.length, floor = p.map(Math.floor), t = p.map((x, i) => x - floor[i]);
  const weights = t.map(fade), cell = fill(d), delta = fill(d);
  let result = 0;
  for (let k = 0; k < (1 << d); k++) {
    let weight = 1;
    for (let j = 0; j < d; j++) {
      const bit = (k >>> j) & 1;
      weight *= bit ? weights[j] : 1 - weights[j];
      cell[j] = floor[j] + bit;
      delta[j] = t[j] - bit;
    }
    const h = latticeHash(cell, seed, period);
    result += weight * (kind === "value" ? (h >>> 8) / 8388608 - 1 : gradient(h, delta, kind === "perlin"));
  }
  return result;
}
function simplex(p, seed, open) {
  const d = p.length, f = (Math.sqrt(d + 1) - 1) / d, g = (1 / Math.sqrt(d + 1) - 1) / d;
  const skew = open ? g : f, unskew = open ? f : g;
  const shift = p.reduce((a,b) => a+b) * skew;
  const base = p.map(x => Math.floor(x + shift));
  const t = p.map((x, i) => x + shift - base[i]);
  const order = t.map((_, i) => i).sort((i, j) => t[j] - t[i]);
  const cell = base.slice(), delta = fill(d);
  let result = 0;
  // OpenSimplex uses the stretched lattice. Enumerate the full support radius,
  // including extra vertices outside the simplex containing the sample.
  for (let k = 0; k < (open ? 4 ** d : d+1); k++) {
    if (open) for (let j = 0; j < d; j++) cell[j] = base[j] + ((k >>> (2*j)) & 3) - 1;
    else if (k) cell[order[k-1]]++;
    const offset = cell.reduce((a,b) => a+b) * unskew;
    let attenuation = open ? 2 : 0.5;
    for (let j = 0; j < d; j++) {
      delta[j] = p[j] - cell[j] - offset;
      attenuation -= delta[j] ** 2;
    }
    if (attenuation > 0) result += attenuation ** 4 * gradient(latticeHash(cell,seed), delta, true);
  }
  return result * (open ? 0.25 : [0,0,90,105,120][d]);
}
function cellular(p, seed, { period, jitter, output }) {
  const d = p.length, base = p.map(Math.floor), cell = fill(d), feature = fill(d);
  let first = Infinity, second = Infinity, nearest, id;
  for (let k = 0; k < 5 ** d; k++) {
    let bound = 0;
    for (let j = 0, n = k; j < d; j++, n = Math.floor(n/5)) {
      cell[j] = base[j] + (n%5) - 2;
      bound += Math.max(0, Math.abs(p[j] - (cell[j]+0.5)) - 0.5*jitter) ** 2;
    }
    if (bound > second) continue;
    const h = latticeHash(cell, seed, period);
    let distance = 0;
    for (let j = 0; j < d; j++) {
      feature[j] = cell[j] + 0.5 + jitter * ((mix32(h + j + 1) >>> 8) / 16777216 - 0.5);
      distance += (p[j] - feature[j]) ** 2;
    }
    if (distance < first) {
      second = first; first = distance; id = h;
      if (output === "position") nearest = feature.slice();
    } else if (distance < second) second = distance;
  }
  if (output === "position") return nearest;
  if (output === "id") return id;
  return output === "f1" ? Math.sqrt(first) : output === "f2" ? Math.sqrt(second) : Math.sqrt(second) - Math.sqrt(first);
}
function noise(kind, dimensions) {
  const cells = kind === "cellular" || kind === "worley";
  const triangular = kind === "simplex" || kind === "openSimplex";
  return {dimensions, compile(d, params, inputs, seed) {
    only(params, ["frequency", "offset", ...triangular ? [] : ["period"], ...cells ? ["output","jitter"] : []]);
    const {frequency = 1, offset = fill(d), period, output = "f1", jitter = 1} = params;
    positive(frequency); vector(offset, d, coordinate);
    const parameters = {frequency, offset};
    if (period !== undefined) parameters.period = vector(period,d,n => integer(n,1,1048576));
    if (cells) {
      check(["f1","f2","difference","id","position"].includes(output), "Unknown cellular output");
      Object.assign(parameters, {output, jitter: number(jitter,0,1)});
    }
    return {parameters, cost: cells ? 5**d : kind === "openSimplex" ? 4**d : triangular ? d+1 : 2**d,
      output: output === "position" ? "vector" : "scalar",
      evaluate(point, salt) {
        const p = point.map((x,i) => coordinate(x*frequency+offset[i]));
        if (cells) return cellular(p, seed ^ salt, parameters);
        if (triangular) return simplex(p, seed ^ salt, kind === "openSimplex");
        return lattice(p, seed ^ salt, kind, period);
      }};
  }};
}
export const noiseOperations = {
  value: noise("value",[1,2,3,4]), gradient: noise("gradient",[1,2,3,4]),
  perlin: noise("perlin",[2,3,4]), simplex: noise("simplex",[2,3,4]), openSimplex: noise("openSimplex",[2,3,4]),
  worley: noise("worley",[2,3]), cellular: noise("cellular",[2,3])
};
