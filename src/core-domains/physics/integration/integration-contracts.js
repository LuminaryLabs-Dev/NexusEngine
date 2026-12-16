import { canonicalizePortableValue } from "../contracts/portable-value.js";
import { normalizeDetectionQuaternion } from "../detection/detection-contracts.js";

export function requireValue(ok, reason) {
  if (!ok) throw new TypeError("Physics: " + reason);
}
export function identity(id) {
  requireValue(typeof id === "string" && id.trim() === id && id.length > 0, "invalid identity");
  return id;
}
export function index(value) {
  requireValue(Number.isSafeInteger(value) && value >= 0, "invalid generation, tick or sequence");
  return value || 0;
}
export function finite(x) {
  requireValue(Number.isFinite(x), "expected finite number");
  return x || 0;
}
export function vector(v) {
  if (v && !Array.isArray(v)) v = [v.x,v.y,v.z];
  requireValue(Array.isArray(v) && v.length === 3, "expected vector");
  return [finite(v[0]),finite(v[1]),finite(v[2])];
}
export const quaternion = q => normalizeDetectionQuaternion(q,"Physics orientation");
export const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;
export const byId = (a,b) => compare(a.id,b.id);
export const canonical = value => JSON.stringify(canonicalizePortableValue(value));
export function unique(items, key = item => identity(item.id)) {
  const result = new Map();
  for (const item of items) {
    const id = key(item);
    if (result.has(id)) throw new TypeError("Physics: duplicate identity " + id);
    result.set(id,item);
  }
  return result;
}
export function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}
export const detached = value => freeze(canonicalizePortableValue(value));

export function frameKey({worldId, epoch, topology, stepId, providerId}) {
  return {worldId:identity(worldId), epoch:index(epoch), topology:index(topology),
    stepId:index(stepId), providerId:identity(providerId)};
}

// Only a single converged fixed step is publishable. A lifecycle receipt alone
// says nothing about whether Body applied the corresponding solver writes.
export function joinFrame(key, solver, body, lifecycle, expectedIds) {
  const frame = frameKey(key);
  const {stepId,providerId} = frame;
  requireValue(solver.ok && solver.ticks === 1 && !solver.dropped && solver.steps.length === 1 &&
    solver.steps[0].tickId === stepId && solver.steps[0].islands.every(i => i.converged), "uncommitted solve");
  requireValue(body.stepId === stepId && lifecycle.stepId === stepId && lifecycle.providerId === providerId &&
    lifecycle.frame.bodyRevision === index(body.bodyRevision) &&
    canonical(frameKey(lifecycle.frame)) === canonical(frame), "mismatched frame receipt");
  const ids = new Set(expectedIds);
  requireValue(new Set(body.changedBodyIds).size === body.changedBodyIds.length &&
    body.changedBodyIds.every(id => ids.has(id)), "unexpected body write");
  return Object.freeze({...frame, bodyRevision:body.bodyRevision, changedBodyIds:Object.freeze([...body.changedBodyIds].sort())});
}
