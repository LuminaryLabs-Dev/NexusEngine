export function check(ok, message) { if (!ok) throw new TypeError(message); }
export function record(value) {
  check(value && Object.getPrototypeOf(value) === Object.prototype, "Expected plain spatial object");
}
export function only(value, keys) {
  record(value);
  for (const key of Object.keys(value)) check(keys.includes(key), "Unknown spatial parameter " + key);
}
export function number(n, min = -1e12, max = 1e12) {
  check(Number.isFinite(n) && n >= min && n <= max, "Spatial number outside bounds");
  return n;
}
export function integer(n, min, max) {
  check(Number.isSafeInteger(n), "Expected spatial integer");
  return number(n, min, max);
}
export const coordinate = n => number(n, -2147483644, 2147483644);
export const positive = n => number(n, 1e-12);
export function vector(a, d, validate = number) {
  check(Array.isArray(a) && a.length === d, "Invalid vector dimensions");
  for (let j = 0; j < d; j++) validate(a[j]);
  return a;
}
export const fill = (d, x = 0) => Array(d).fill(x);
export function unit(a) {
  const length = Math.hypot(...a);
  return a.map(x => length ? x / length : 0);
}
export function dot(a, b) { return a.reduce((s, x, i) => s + x * b[i], 0); }
export function add(a, b, scale = 1) { return a.map((x, i) => x + scale * b[i]); }
