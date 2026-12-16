import { pairKey } from "../detection/pair-order.js";
import { normalizeBroadPhasePair, normalizeCollisionDetectionResult, normalizeDetectionVector } from "../detection/detection-contracts.js";

export function contactPair(pair) {
  const {key, ...record} = pair;
  const order = normalizeBroadPhasePair(record);
  // Proxy IDs may contain the broad-phase display delimiter.
  const expected = pairKey(order);
  if (key !== undefined && key !== expected) throw new TypeError("Invalid pair key");
  return { ...order, key: expected };
}

export function contactNormal(vector) {
  const v = normalizeDetectionVector(vector, "Contact normal");
  const length = Math.hypot(...v);
  if (!Number.isFinite(length) || !length) throw new RangeError("Invalid contact normal");
  return v.map(x => x / length || 0);
}

export function contactPoint(a, b) {
  const start = normalizeDetectionVector(a, "First witness");
  const end = normalizeDetectionVector(b, "Second witness");
  return start.map((x, i) => x / 2 + end[i] / 2);
}

// Witnesses follow the input pair order. Orient the normal toward canonical B.
export function contactManifold(pair, results, sensor = false) {
  if (typeof sensor !== "boolean" || !Array.isArray(results)) throw new TypeError("Invalid manifold inputs");
  const ordered = contactPair(pair);
  const reverse = pair.proxyAId.trim() !== ordered.proxyAId;
  const points = [];
  for (const input of results) {
    const hit = normalizeCollisionDetectionResult(input);
    if (hit.pair && contactPair(hit.pair).key !== ordered.key) throw new Error("Mismatched pair");
    if (hit.status === "separated") continue;
    if (!hit.intersects) throw new Error("Unresolved collision result");
    const normal = contactNormal(hit.normal);
    points.push({
      point: contactPoint(hit.pointA, hit.pointB),
      normal: reverse ? normal.map(x => -x || 0) : normal,
      depth: hit.depth
    });
  }
  points.sort(comparePoints);
  return points.length ? { pair: ordered, sensor, points } : null;
}

function compare(a,b) { return a < b ? -1 : a > b ? 1 : 0; }

function comparePoints(a,b) {
  return b.depth - a.depth || compare(JSON.stringify([a.point,a.normal]), JSON.stringify([b.point,b.normal]));
}

function indexFrame(frame) {
  const index = new Map();
  for (const manifold of frame) {
    const {pair, sensor, points} = manifold;
    if (typeof sensor !== "boolean" || !Array.isArray(points) || !points.length) throw new TypeError("Invalid contact frame");
    const {key, ...record} = pair;
    const canonical = contactPair(record);
    if (canonical.key !== key || pairKey(record) !== key) throw new Error("Invalid contact key or orientation");
    if (index.has(key)) throw new Error("Duplicate pair");
    const normalized = Array.from(points, point => {
      const position = normalizeDetectionVector(point.point, "Contact position");
      const normal = contactNormal(point.normal);
      if (!Number.isFinite(point.depth) || point.depth < 0) throw new RangeError("Invalid depth");
      return { ...point, point: position, normal };
    });
    normalized.sort(comparePoints);
    index.set(key, { ...manifold, pair: canonical, points: normalized });
  }
  return index;
}

// Caller owns both frame snapshots, so replay does not mutate a hidden cache.
export function contactPersistence(previous, current) {
  return indexedTransitions(indexFrame(previous),indexFrame(current),true);
}

// The pipeline has already validated and owns its immutable frame. Diff
// keys and sensor flags directly, without copying every witness twice.
export function indexedTransitions(before,after,copy=false) {
  const events = [];
  function emit(phase, manifold) {
    events.push({ phase, sensor: manifold.sensor, manifold: copy ? structuredClone(manifold) : manifold });
  }
  for (const key of [...new Set([...before.keys(), ...after.keys()])].sort(compare)) {
    const old = before.get(key), next = after.get(key);
    if (old && next && old.sensor === next.sensor) emit("stay", next);
    else {
      if (old) emit("exit", old);
      if (next) emit("enter", next);
    }
  }
  return events;
}

export function contactEvents(sensor, phase) {
  return events => events.filter(e => e.sensor === sensor && e.phase === phase).map(e => structuredClone(e.manifold));
}

export function contactImpulse(normal, magnitude) {
  if (!Number.isFinite(magnitude) || magnitude < 0) throw new RangeError("Invalid impulse magnitude");
  return contactNormal(normal).map(x => x * magnitude || 0);
}
