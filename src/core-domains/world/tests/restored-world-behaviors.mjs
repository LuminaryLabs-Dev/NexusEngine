import assert from "node:assert/strict";

import { createEngine } from "../../../engine.js";
import { createAuthoringDomain } from "nexusengine/domains/authoring";
import { createSpatialKit } from "../../spatial/index.js";
import { createWorldDomain } from "../index.js";
import { createProceduralGenerationKit, createProceduralSnapshot, proceduralAlgorithms } from "../generation/kits/procedural-generation-kit/index.js";
import { createNavMeshFromWalkability, createNavMeshKit } from "../navigation/navmesh/kits/navmesh-kit/index.js";
import { createAStarPathfinder, createPathfindingKit, navigationAdapters } from "../navigation/pathfinding/kits/pathfinding-kit/index.js";
import { createRouteFieldKit } from "../navigation/route-field/kits/route-field-kit/index.js";
import { createLandmarkGuidanceKit } from "../navigation/landmark-guidance/kits/landmark-guidance-kit/index.js";
import { bakeTerrainCell, createTerrainKit, sampleTerrain, terrainLayers } from "../terrain/kits/terrain-kit/index.js";
import { createWaterSurfaceKit } from "../water-surface/kits/water-surface-kit/index.js";

const base = { width: 14, height: 14, regionCount: 2, roomSize: { min: 2, max: 3 }, pointCount: 2, obstacleDensity: 0 };
const snapshotA = createProceduralSnapshot({ ...base, seed: "a" });
const snapshotB = createProceduralSnapshot({ ...base, seed: "a", algorithms: [proceduralAlgorithms.regionGraph({ mode: "changed" })] });
assert.notEqual(snapshotA.signature, snapshotB.signature);
snapshotA.walkability.cells[0].x = 999;
assert.notEqual(createProceduralSnapshot({ ...base, seed: "a" }).walkability.cells[0].x, 999);

assert.throws(() => createNavMeshFromWalkability({ width: 2, height: 2, cells: [
  { key: "same", x: 0, y: 0, walkable: true },
  { key: "same", x: 1, y: 0, walkable: true }
] }), /duplicate key/);
assert.throws(() => createNavMeshFromWalkability({ width: 2, height: 2, cells: [
  { key: "a", x: 0, y: 0, walkable: true },
  { key: "b", x: 0, y: 0, walkable: true }
] }), /duplicate coordinate/);

const negativeAdapter = {
  key: (node) => node.id,
  neighbors: (node) => node.id === "a" ? [{ id: "b" }] : [],
  cost: () => -1,
  heuristic: () => 0,
  point: (node) => node
};
assert.throws(() => createAStarPathfinder({ adapter: negativeAdapter }).findPath({ start: { id: "a" }, goal: { id: "b" } }), /cannot be negative/);

const proceduralKit = createProceduralGenerationKit({ ...base, seed: "installed" });
const engine = createEngine({ kits: [createSpatialKit(), createWorldDomain(), proceduralKit] });
const generated = engine.n.proceduralGeneration.getGeneratedSnapshot();
engine.installKit(createNavMeshKit({ walkability: generated.walkability, sourceSignature: generated.signature }));
engine.installKit(createPathfindingKit());
const pathReceipt = engine.n.pathfinding.requestPath({ operationId: "path:1", mode: "navmesh2d", start: generated.regions[0].position, goal: generated.regions.at(-1).position });
assert.equal(pathReceipt.result.status, "resolved");
const pathState = engine.n.pathfinding.getSnapshot();
assert.deepEqual(engine.n.pathfinding.requestPath({ operationId: "path:1", mode: "navmesh2d", start: generated.regions[0].position, goal: generated.regions.at(-1).position }), pathReceipt);
assert.deepEqual(engine.n.pathfinding.getSnapshot(), pathState);
assert.throws(() => engine.n.pathfinding.requestPath({ operationId: "path:1", mode: "navmesh2d", start: generated.regions[0].position, goal: { x: 999, y: 0, z: 999 } }), /different content/);

engine.installKit(createRouteFieldKit({ markers: [{ id: "b", x: 1, y: 0, metadata: { nested: { value: 1 } } }, { id: "a", x: -1, y: 0 }] }));
const routeBefore = engine.n.routeField.getSnapshot();
const routeQuery = engine.n.routeField.nearestMarker({ x: 0, y: 0 });
assert.equal(routeQuery.marker.id, "a");
routeQuery.marker.metadata.changed = true;
assert.deepEqual(engine.n.routeField.getSnapshot(), routeBefore);

engine.installKit(createLandmarkGuidanceKit({ landmarks: [{ id: "done", completed: true }, { id: "target", x: 2, y: 0 }] }));
assert.equal(engine.n.landmarkGuidance.getState().completedCount, 1);
const completion = engine.n.landmarkGuidance.complete({ operationId: "landmark:target", landmarkId: "target" });
const landmarkState = engine.n.landmarkGuidance.getSnapshot();
assert.deepEqual(engine.n.landmarkGuidance.complete({ operationId: "landmark:target", landmarkId: "target" }), completion);
assert.deepEqual(engine.n.landmarkGuidance.getSnapshot(), landmarkState);
assert.throws(() => engine.n.landmarkGuidance.complete({ operationId: "landmark:again", landmarkId: "target" }), /already completed/);

const terrainConfig = {
  seed: "seams",
  chunkSize: 8,
  resolution: 4,
  layers: [terrainLayers.baseNoise({ amplitude: 2, frequency: 0.07 }), terrainLayers.carve({ id: "far-spline", depth: 3, falloff: 4, points: [{ x: 96, z: 0 }, { x: 112, z: 0 }] })]
};
const left = bakeTerrainCell(terrainConfig, { x: 0, z: 0 });
const right = bakeTerrainCell(terrainConfig, { x: 1, z: 0 });
for (let row = 0; row <= left.resolution; row += 1) {
  const leftEdge = left.samples[row * (left.resolution + 1) + left.resolution];
  const rightEdge = right.samples[row * (right.resolution + 1)];
  assert.deepEqual(leftEdge, rightEdge);
}
const carved = sampleTerrain(terrainConfig, { x: 104, z: 0 }).height;
const uncarved = sampleTerrain({ ...terrainConfig, layers: [terrainConfig.layers[0]] }, { x: 104, z: 0 }).height;
assert.ok(carved < uncarved);
engine.installKit(createTerrainKit(terrainConfig));
engine.n.terrain.updateFocus({ operationId: "terrain:focus", x: 0, z: 0 });
assert.ok(engine.n.terrain.listCells().length > 0);
const cellId = engine.n.terrain.listCells()[0].id;
engine.n.terrain.releaseCell({ operationId: "terrain:release", cellId });
assert.equal(engine.n.terrain.getCell(cellId), null);

engine.installKit(createWaterSurfaceKit({ autoAdvance: false, zones: [{ id: "pool", x: 0, y: 0, radius: 5, metadata: { nested: true } }] }));
const waterBefore = engine.n.waterSurface.getSnapshot();
const water = engine.n.waterSurface.query({ x: 0, y: 0 });
water.zones.push("changed");
assert.deepEqual(engine.n.waterSurface.getSnapshot(), waterBefore);

const loaded = engine.n.pathfinding.getSnapshot();
engine.n.pathfinding.loadSnapshot(loaded);
const loadedOnce = engine.n.pathfinding.getSnapshot();
engine.n.pathfinding.loadSnapshot(loaded);
assert.deepEqual(engine.n.pathfinding.getSnapshot(), loadedOnce);

// One generation result supplies traversal, exclusion areas and both assembly layers.
{
  const { layout } = engine.n.proceduralGeneration;
  const before = engine.n.proceduralGeneration.getSnapshot();
  const config = { columns: 4, rows: 3, spacing: 5, width: 1.6, shore: true };
  const input = { seed: 23, config }, original = structuredClone(input);
  const district = layout(input);
  const { navigation, pavement, paths, slots, regions } = district;
  const { nodes, edges } = navigation;
  assert.deepEqual(layout(input), district);
  assert.deepEqual(input, original);
  assert.equal(nodes.length, 14);
  assert.equal(pavement.length, 12 + edges.length);
  assert.equal(paths.length, edges.length);
  assert.ok(edges.length >= nodes.length);
  assert.equal(slots.filter(s => s.tags.includes("lot")).length, 4);
  assert.equal(slots.filter(s => s.tags.includes("waterfront")).length, 3);
  assert.ok(slots.some(s => s.tags.includes("tree")));
  assert.ok(regions.some(r => r.id === "water"));
  assert.equal(new Set(pavement.map(s => s.id)).size, pavement.length);
  const points = new Map(nodes.map(n => [n.id, n.position]));
  assert.deepEqual(points.get("pier-0"), [-2.5, 0, 7.8]);
  assert.deepEqual(points.get("pier-1"), [2.5, 0, 7.8]);
  for (const [index, { from, to }] of edges.entries()) {
    const path = paths[index], strip = pavement.find(s => s.id === path.id);
    const a = points.get(from), b = points.get(to);
    assert.deepEqual(path.points, [a, b]);
    assert.equal(path.width, config.width);
    assert.equal(strip.yaw, a[0] === b[0] ? 0 : Math.PI / 2);
    assert.deepEqual(strip.scale, [path.width, 1, strip.size[1]]);
    const length = Math.hypot(a[0] - b[0], a[2] - b[2]);
    const margin = strip.tags.includes("pier") ? path.width / 2 : path.width;
    assert.ok(Math.abs(length - strip.size[1] - margin) < 1e-9);
  }
  const route = createAStarPathfinder({ adapter: navigationAdapters.navmesh3d(navigation) });
  for (const { position } of nodes)
    assert.equal(route.findPath({ start: points.get("pier-1"), goal: position }).status, "resolved");
  const crossing = engine.n.pathfinding.requestPath({ operationId: "crossing", mode: "navmesh3d",
    graph3d: navigation, start: points.get("pier-0"), goal: points.get("pier-1") });
  assert.deepEqual(crossing.result.nodes.map(n => n.id), ["pier-0", "1-2", "2-2", "pier-1"]);
  assert.ok(Math.abs(crossing.result.cost - 10.6) < 1e-9);
  assert.throws(() => navigationAdapters.navmesh3d({ nodes, edges: [{ from: "0-0", to: "absent" }] }), /edge/);
  const inland = layout({ seed: 0xffffffff, config: { shore: false, density: 0 } });
  assert.equal(inland.navigation.nodes.length, 12);
  assert.ok(inland.slots.every(slot => slot.tags.includes("tree")));
  assert.ok(inland.pavement.every(slot => !slot.tags.includes("pier")));
  assert.ok(Array.from({ length: 8 }, (_, seed) => layout({ seed, config }))
    .some(candidate => JSON.stringify(candidate.navigation.edges) !== JSON.stringify(edges)));
  const terrain = { waterLevel: -0.1, layers: [terrainLayers.flat({ height: 0.1 }),
    terrainLayers.carve({ points: [{ x: 5, z: 2.5 }], depth: 0.3, falloff: 1 })] };
  const filtered = layout({ seed: 23, config: { ...config, terrain, density: 1 } });
  assert.ok(filtered.regions.some(r => r.id === "reserve-2-1"));
  assert.ok(filtered.slots.every(s => s.id !== "lot-2-1" && s.position[1] === 0.1));
  assert.deepEqual(filtered.navigation, navigation);
  assert.throws(() => layout({ ...input, seed: 0x100000000 }), /seed/);
  for (const patch of [{ rows: 1 }, { columns: 33 }, { width: 5 }, { shore: 1 },
    { density: -1 }, { pierColumns: [1, 1] }, { pierColumns: [1, 8] }, { unknown: 0 }])
    assert.throws(() => layout({ seed: 4, config: { ...config, ...patch } }));

  for (const kit of createAuthoringDomain()) engine.installKit(kit);
  const module = (id, tags, size = 1) => ({ fields: {
    id: { value: id }, tags: { value: tags }, scale: { value: [size, 1, size] }, scene: "unit.scene",
  } });
  const doc = {
    id: "ConnectedDistrict", version: "1", inputs: { seed: "integer", config: "object" },
    steps: [
      { id: "plan", use: "world.layout", bind: { seed: "input.seed", config: "input.config" } },
      { id: "box", use: "geometry.primitive", bind: { parameters: { value: { type: "box", size: 1 } } } },
      { id: "unit", use: "scene.compose", bind: { geometry: "box.mesh" } },
      { id: "road", use: "assembly.place", bind: {
        slots: "plan.pavement", modules: { items: [module("paver", [])] },
      } },
      { id: "site", use: "assembly.place", bind: {
        slots: "plan.slots", paths: "plan.paths", regions: "plan.regions",
        modules: { items: [module("structure", ["lot"], 3.05), module("plant", ["tree"], 1.05)] },
      } },
    ],
    outputs: { navigation: "plan.navigation", paving: "road.placements", sites: "site.placements",
      rejected: "site.rejected", missing: "road.rejected" },
  };
  const { outputs, receipt } = await engine.n.sequence.run(doc, input, { record: true });
  assert.deepEqual(outputs.navigation, navigation);
  assert.deepEqual(outputs.rejected, []);
  assert.deepEqual(outputs.missing, []);
  assert.equal(outputs.paving.length, pavement.length);
  assert.equal(outputs.sites.length, slots.length);
  assert.deepEqual((await engine.n.sequence.reproduce(receipt)).outputs, outputs);
  assert.deepEqual(engine.n.proceduralGeneration.getSnapshot(), before);
}

console.log("restored World behaviors: ok");
