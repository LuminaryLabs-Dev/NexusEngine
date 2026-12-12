import { authoringError as error } from "../contracts/value.js";

export const vadd = (a, b) => a.map((n, i) => n + b[i]);
export const vsub = (a, b) => a.map((n, i) => n - b[i]);
export const vmul = (a, s) => a.map((n) => n * s);
export const vdot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
export const vcross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export function vunit(a) {
  const n = Math.hypot(...a);
  if (n < 1e-12)
    throw error("AUTHORING_DEGENERATE_VECTOR", "Cannot normalize zero vector.");
  return vmul(a, 1 / n);
}
