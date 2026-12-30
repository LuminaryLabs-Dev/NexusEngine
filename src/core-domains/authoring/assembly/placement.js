import { createSeededRandom, shuffleSeeded } from "nexusengine/foundation";
import {
  authoringError as error, canonicalGraph, freeze, requireFields,
  requireInteger, requireNumber, requireText, vector,
} from "../contracts/value.js";
import { normalizeTransform, quatAxis, quatRotate, transformPoint } from "../contracts/transforms.js";
import { vadd, vdot, vsub } from "../mesh/vectors.js";
import { composeSceneOperation } from "./services.js";

const invalid = message => error("AUTHORING_INVALID_PLACEMENT", message);
const gap = n => requireNumber(n ?? 0, "clearance", 0, 1e6);
const angle = n => requireNumber(n ?? 0, "yaw", -1e6, 1e6);
const scaled = (p, scale) => p.map((n, i) => n * scale[i]);
const zero = [0, 0, 0];
const up = [0, 1, 0];
const tolerance = 1e-9;

function list(values, name, min, max) {
  if (!Array.isArray(values)) throw invalid(name + " must be an array.");
  requireInteger(values.length, name, min, max);
  return values;
}

function records(values, name, fields, min = 0, max = 4096) {
  const seen = new Set();
  for (const item of list(values, name, min, max)) {
    requireFields(item, ["id", ...fields], name);
    requireText(item.id, name + " ID");
    if (seen.has(item.id)) throw invalid("Duplicate " + name + " ID " + item.id);
    seen.add(item.id);
    for (const tag of list(item.tags ?? [], "tags", 0, 64)) requireText(tag, "tag");
  }
  return values;
}

// Y-up, right-handed. Reserve oriented XZ footprints across all heights.
// A path segment is a zero-depth box with a round buffer of half its width.
function box([x, , z], [width, depth], yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { center: [x, z], axes: [[c, -s], [s, c]], half: [width / 2, depth / 2] };
}

function area(item) {
  const size = vector(item.size, 2, "width and depth");
  for (const n of size) requireNumber(n, "dimension", 1e-6, 1e9);
  return box(vector(item.position), size, angle(item.yaw));
}

const radius = (b, axis) =>
  b.half[0] * Math.abs(vdot(b.axes[0], axis)) + b.half[1] * Math.abs(vdot(b.axes[1], axis));

function contains(a, b) {
  const delta = vsub(a.center, b.center);
  return a.axes.every((axis, i) =>
    Math.abs(vdot(delta, axis)) + radius(b, axis) <= a.half[i] + tolerance);
}

// Separated rectangles attain the minimum distance at a corner and an
// opposing edge. Testing both directions avoids inflated diagonal margins.
function cornerNear(a, b, margin) {
  const [x, z] = vsub(a.center, b.center);
  for (const i of [-a.half[0], a.half[0]]) {
    for (const j of [-a.half[1], a.half[1]]) {
      const p = [x + i * a.axes[0][0] + j * a.axes[1][0],
        z + i * a.axes[0][1] + j * a.axes[1][1]];
      const dx = Math.max(0, Math.abs(vdot(b.axes[0], p)) - b.half[0]);
      const dz = Math.max(0, Math.abs(vdot(b.axes[1], p)) - b.half[1]);
      if (Math.hypot(dx, dz) < margin - tolerance) return true;
    }
  }
  return false;
}

function obstructs(a, b, margin) {
  const delta = vsub(a.center, b.center);
  let separated = false;
  for (const axis of [...a.axes, ...b.axes]) {
    const separation = Math.abs(vdot(delta, axis)) - radius(a, axis) - radius(b, axis);
    if (separation >= margin - tolerance) return false;
    if (separation >= -tolerance) separated = true;
  }
  return !separated || cornerNear(a, b, margin) || cornerNear(b, a, margin);
}

function reservations(regions, paths) {
  const blocked = records(regions, "region", ["position", "size", "yaw"]).map(r =>
    ({ id: r.id, reason: "region", box: area(r), buffer: 0, clearance: 0 }));
  for (const path of records(paths, "path", ["points", "width"])) {
    const buffer = requireNumber(path.width, "path width", 1e-6, 1e9) / 2;
    const points = list(path.points, "path points", 2, 4096).map(p => vector(p));
    for (let i = 1; i < points.length; i++) {
      if (blocked.length >= 16384) throw invalid("Too many path segments.");
      const [x, , z] = points[i - 1], [dx, , dz] = vsub(points[i], points[i - 1]);
      blocked.push({ id: path.id, reason: "path", buffer, clearance: 0,
        box: box([x + dx / 2, 0, z + dz / 2], [Math.hypot(dx, dz), 0], Math.atan2(-dz, dx)) });
    }
  }
  return blocked;
}

// Reuse scene composition for the exact hierarchy, visibility and node edits
// consumers will see. Cache this base-pose envelope once per module.
function envelope(module, overrides) {
  const { scene } = composeSceneOperation.execute({
    instances: [{ id: module.id, scene: module.scene, overrides }],
  }, { context: {} });
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let count = 0;
  for (const node of scene.instances) {
    if (!node.included || !node.meshId) continue;
    const mesh = scene.meshes[node.meshId];
    if ((count += mesh.vertices.length) > 2_000_000) throw invalid("Module vertex budget exceeded.");
    for (const vertex of mesh.vertices) {
      const p = transformPoint(node.worldMatrix, vertex.position);
      for (const i of [0, 1, 2]) {
        lo[i] = Math.min(lo[i], p[i]);
        hi[i] = Math.max(hi[i], p[i]);
      }
    }
  }
  if (!count) throw invalid("Module needs visible geometry: " + module.id);
  return { center: lo.map((n, i) => (n + hi[i]) / 2), size: vsub(hi, lo) };
}

function checkEdits(edits) {
  if (!edits || typeof edits !== "object" || Array.isArray(edits)) throw invalid("Expected node overrides.");
  for (const patch of Object.values(edits)) {
    requireFields(patch, ["name", "transform", "visible", "materials", "components", "meshId"], "instance override");
    if (patch.transform !== undefined) normalizeTransform(patch.transform);
  }
  return edits;
}

function prepare(module) {
  const { connector = {}, scaleRange = [1, 1], yawChoices = [0], overrides = {} } = module;
  requireFields(connector, ["position", "yaw"], "connector");
  const [min, max] = vector(scaleRange, 2, "scale range");
  requireNumber(min, "minimum scale", 1e-6, 1e6);
  requireNumber(max, "maximum scale", min, 1e6);
  list(yawChoices, "yaw choices", 1, 32).forEach(angle);
  const scale = normalizeTransform({ scale: module.scale }).scale;
  for (const factor of scaleRange) normalizeTransform({ scale: scale.map(n => n * factor) });
  const bounds = envelope(module, checkEdits(overrides));
  return { ...module, overrides, bounds, scale, min, max, yawChoices,
    weight: requireNumber(module.weight ?? 1, "weight", 1e-6, 1e6),
    limit: requireInteger(module.limit ?? 4096, "limit", 0, 4096),
    clearance: gap(module.clearance), anchor: vector(connector.position ?? zero),
    yaw: angle(connector.yaw), count: 0 };
}

function fit(module, slot, patch, bounds, scale, twist) {
  const yaw = slot.yaw + twist - module.yaw;
  const rotation = quatAxis(up, yaw);
  const target = vadd(slot.position, quatRotate(quatAxis(up, slot.yaw), patch.offset));
  const translation = vsub(target, quatRotate(rotation, scaled(module.anchor, scale)));
  const position = vadd(translation, quatRotate(rotation, scaled(bounds.center, scale)));
  const [width, , depth] = scaled(bounds.size, scale).map(Math.abs);
  const size = [width, depth];
  return { transform: normalizeTransform({ translation, rotation, scale }),
    footprint: { id: slot.id, position, size, yaw }, box: box(position, size, yaw) };
}

function nodeEdits(base, patch) {
  const edits = { ...base };
  for (const [id, change] of Object.entries(patch)) {
    const old = Object.hasOwn(base, id) ? base[id] : {};
    const next = { ...old, ...change };
    for (const key of ["components", "transform"]) {
      if (change[key]) next[key] = { ...old[key], ...change[key] };
    }
    Object.defineProperty(edits, id, { value: next, enumerable: true });
  }
  return edits;
}

export function placeAuthoringModules(input) {
  const data = canonicalGraph(input);
  requireFields(data, ["slots", "modules", "paths", "regions", "seed", "clearance", "overrides"], "placement");
  const seed = requireInteger(data.seed ?? 0, "seed", 0, 0xffffffff);
  const clearance = gap(data.clearance);
  const blocked = reservations(data.regions ?? [], data.paths ?? []);
  const modules = records(data.modules, "module", ["scene", "tags", "weight", "limit", "connector",
    "scale", "scaleRange", "yawChoices", "clearance", "overrides"], 1, 256).map(prepare);
  const slots = records(data.slots, "slot", ["position", "size", "tags", "yaw", "scale", "required", "clearance"]);
  const overrides = requireFields(data.overrides ?? {}, slots.map(s => s.id), "slot overrides");
  const instances = [], placements = [], rejected = [];
  let attempts = 0, comparisons = 0, nodes = 0;
  // Required lots take priority. Preserve author order within each group.
  for (const slot of [...slots].sort((a, b) => Number(!!b.required) - Number(!!a.required))) {
    const lot = area(slot), id = slot.id;
    slot.yaw = angle(slot.yaw);
    const slotScale = normalizeTransform({ scale: slot.scale }).scale;
    const patch = Object.hasOwn(overrides, id) ? overrides[id] : {};
    requireFields(patch, ["active", "moduleId", "offset", "yaw", "scale", "overrides"], "slot override");
    if (typeof (slot.required ?? false) !== "boolean" || typeof (patch.active ?? true) !== "boolean")
      throw invalid("Expected boolean required and active flags.");
    patch.offset = vector(patch.offset ?? zero);
    if (patch.overrides !== undefined) checkEdits(patch.overrides);
    if (patch.yaw !== undefined) angle(patch.yaw);
    if (patch.scale !== undefined) normalizeTransform({ scale: patch.scale });
    if (patch.moduleId !== undefined && !modules.some(m => m.id === patch.moduleId))
      throw invalid("Unknown module " + patch.moduleId);
    const minGap = Math.max(clearance, gap(slot.clearance));
    const candidates = modules.filter(m => (!patch.moduleId || m.id === patch.moduleId)
      && (m.tags ?? []).every(tag => slot.tags?.includes(tag)));
    const rng = createSeededRandom(JSON.stringify([seed, id]));
    // Weighted sampling without replacement. Each slot has its own stream,
    // so editing one unobstructed lot cannot reroll distant structures.
    const ranked = candidates.map(m => ({ m, rank: -Math.log(1 - rng.next()) / m.weight }))
      .sort((a, b) => a.rank - b.rank);
    let failure = { id, reason: patch.active === false ? "disabled" : "tags" };
    choose: for (const { m } of ranked) {
      if (patch.active === false) break;
      if (m.count >= m.limit) { failure = { id, moduleId: m.id, reason: "limit" }; continue; }
      const edits = patch.overrides ? nodeEdits(m.overrides, patch.overrides) : m.overrides;
      const bounds = patch.overrides ? envelope(m, edits) : m.bounds;
      const margin = Math.max(minGap, m.clearance);
      const yaws = patch.yaw === undefined ? shuffleSeeded(rng, m.yawChoices) : [patch.yaw];
      const scales = patch.scale ? [patch.scale] : [...new Set([m.min + (m.max - m.min) * rng.next(), m.min])]
        .map(factor => scaled(m.scale, slotScale).map(n => n * factor));
      for (const scale of scales) for (const yaw of yaws) {
        if (++attempts > 100000) throw invalid("Placement attempt budget exceeded.");
        const candidate = fit(m, slot, patch, bounds, scale, yaw);
        if (!contains(lot, candidate.box)) {
          failure = { id, moduleId: m.id, reason: "size" };
          continue;
        }
        const hit = blocked.find(b => {
          if (++comparisons > 8000000) throw invalid("Placement comparison budget exceeded.");
          return obstructs(candidate.box, b.box, b.buffer + Math.max(margin, b.clearance));
        });
        if (hit) {
          failure = { id, moduleId: m.id, reason: hit.reason, blocker: hit.id };
          continue;
        }
        if ((nodes += 1 + m.scene.assembly.nodes.length) > 100000) throw invalid("Assembly node budget exceeded.");
        const { transform, footprint } = candidate;
        instances.push({ id, scene: m.scene, transform, overrides: edits });
        placements.push({ id, moduleId: m.id, transform, footprint, clearance: margin });
        blocked.push({ id, reason: "neighbor", box: candidate.box, clearance: margin, buffer: 0 });
        m.count++;
        failure = null;
        break choose;
      }
    }
    if (failure && slot.required)
      throw error("AUTHORING_PLACEMENT_BLOCKED", "Required slot " + id + " blocked: " + failure.reason, failure);
    if (failure) rejected.push(failure);
  }
  return freeze({ instances, placements, rejected });
}

export const placeAssemblyOperation = {
  id: "assembly.place", method: "place", version: "1", pure: true,
  inputs: { slots: "array", modules: "array" },
  optionalInputs: { seed: "integer", clearance: "number", regions: "array", paths: "array", overrides: "object" },
  outputs: { instances: "array", placements: "array", rejected: "array" },
  execute: placeAuthoringModules,
};
