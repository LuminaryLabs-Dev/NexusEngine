export { canonicalizePortableValue as copy } from "./contracts/portable-value.js";

export function check(condition, message) {
  if (!condition) throw new TypeError(message);
}
export function id(value) {
  check(typeof value === "string" && value.trim() && value.trim() === value, "Invalid identity");
  return value;
}
export function count(value, minimum = 0) {
  check(Number.isSafeInteger(value) && value >= minimum, "Invalid count");
  return value;
}
export function scalar(value, minimum = -Infinity, maximum = Infinity) {
  check(Number.isFinite(value) && value >= minimum && value <= maximum, "Invalid scalar");
  return value;
}
export function vector(value, size) {
  check(value?.length === size && (Array.isArray(value) || ArrayBuffer.isView(value)), "Invalid vector");
  return Array.from(value, x => scalar(x));
}
export function distinct(values) {
  check(Array.isArray(values) && new Set(Array.from(values,id)).size === values.length, "Duplicate identity");
  return values;
}
