import { booleanValue, rejectFields, requireInteger, requireNumber } from "../../../../../foundation/contract-fields.js";
import { requireObject } from "../../../../../foundation/lifecycle-contracts.js";
import { createSeededRandom, shuffleSeeded } from "../../../../../foundation/seeded-random.js";
import { normalizeTerrainConfig, sampleTerrain } from "../../../terrain/kits/terrain-kit/contracts.js";

function options(input) {
  requireObject(input, "layout");
  rejectFields(input, ["seed", "config"], "layout");
  const { seed, config } = input;
  requireInteger(seed, "seed", { maximum: 0xffffffff });
  requireObject(config, "layout config");
  rejectFields(config, ["columns", "rows", "spacing", "width", "shore", "pierColumns", "pierLength",
    "density", "elevation", "terrain", "maxRelief"], "layout config");
  const { columns = 4, rows = 3, spacing = 5, width = spacing * 0.32, shore = false,
    density = 2 / 3, elevation = 0, maxRelief = spacing * 0.08, pierLength = spacing * 0.4 } = config;
  // Keep even a fully paved grid inside the placement operation's slot budget.
  requireInteger(columns, "columns", { minimum: 2, maximum: 32 });
  requireInteger(rows, "rows", { minimum: 2, maximum: 32 });
  requireNumber(spacing, "spacing", { minimum: 0.01, maximum: 10000 });
  requireNumber(width, "width", { minimum: 0.0001, maximum: spacing / 2 });
  booleanValue(shore, "shore");
  requireNumber(density, "density", { minimum: 0, maximum: 1 });
  requireNumber(elevation, "elevation", { minimum: -1e6, maximum: 1e6 });
  requireNumber(maxRelief, "maxRelief", { minimum: 0 });
  if (!shore && (config.pierColumns !== undefined || config.pierLength !== undefined))
    throw new TypeError("Pier settings require a shore.");
  const inset = Math.floor((columns - 1) / 3);
  const { pierColumns = shore ? [inset, columns - 1 - inset] : [] } = config;
  if (!Array.isArray(pierColumns) || pierColumns.length > columns || (shore && pierColumns.length < 2) ||
      new Set(pierColumns).size !== pierColumns.length) throw new TypeError("Expected distinct pier columns.");
  for (const x of pierColumns) requireInteger(x, "pier column", { maximum: columns - 1 });
  requireNumber(pierLength, "pierLength", { minimum: spacing * 0.2, maximum: 1e5 });
  let terrain;
  if (config.terrain !== undefined) {
    requireObject(config.terrain, "terrain");
    terrain = normalizeTerrainConfig({ seed, ...config.terrain });
  }
  return { seed, columns, rows, spacing, width, shore, density, elevation, maxRelief, pierColumns, pierLength, terrain };
}

// All road geometry, reservations and traversal come from the same edges.
// A junction owns the square at its center, including all the crossing area.
function streets({ seed, columns, rows, spacing, width, elevation, pierColumns, pierLength }, originX, originZ) {
  const nodes = [], edges = [], paths = [], pavement = [];
  const surface = (id, tag, position, depth, yaw = 0) => pavement.push({
    id, position, size: [width, depth], yaw, scale: [width, 1, depth], tags: [tag],
  });
  const junction = (x, z) => nodes[z * columns + x];
  function connect(from, to, pier = false) {
    const id = pier ? to.id : "road-" + from.id + "-" + to.id;
    const [x, , z] = from.position, [endX, , endZ] = to.position;
    edges.push({ from: from.id, to: to.id });
    paths.push({ id, points: [[...from.position], [...to.position]], width });
    if (pier) surface(id, "pier", [x, elevation, endZ - pierLength / 2], pierLength);
    else surface(id, "road", [(x + endX) / 2, elevation, (z + endZ) / 2],
      spacing - width, x === endX ? 0 : Math.PI / 2);
  }
  // Continuous frontages with at least two crossings between every row.
  // Each pier has a direct approach from the row behind the waterfront.
  const xs = Array.from({ length: columns }, (_, x) => x);
  for (let z = 0; z < rows; z++) {
    const crossings = new Set(z === rows - 1 ? pierColumns : []);
    for (const x of shuffleSeeded(createSeededRandom(seed + ":crossings:" + z), xs)) {
      if (crossings.size >= Math.ceil(columns * 2 / 3)) break;
      crossings.add(x);
    }
    for (const x of xs) {
      const id = x + "-" + z, position = [originX + x * spacing, elevation, originZ + z * spacing];
      const node = { id, position };
      nodes.push(node);
      surface("junction-" + id, "junction", [...position], width);
      if (x) connect(junction(x - 1, z), node);
      if (z && crossings.has(x)) connect(junction(x, z - 1), node);
    }
  }
  for (const [i, x] of pierColumns.entries()) {
    const base = junction(x, rows - 1);
    const tip = { id: "pier-" + i, position: [base.position[0], elevation, base.position[2] + width / 2 + pierLength] };
    nodes.push(tip);
    connect(base, tip, true);
  }
  return { navigation: { nodes, edges }, paths, pavement };
}

// Keep the road grade fixed. Sample actual plot centers and corners so wet
// or uneven ground becomes a reserve instead of a building or a tree.
function groundSampler({ elevation, terrain, maxRelief }) {
  if (!terrain) return () => elevation;
  const water = terrain.layers.findLast(layer => layer.kind === "water-influence");
  const level = water ? water.params?.waterLevel ?? terrain.waterLevel ?? 0 : terrain.waterLevel;
  return (x, z, size) => {
    const height = (x, z) => requireNumber(sampleTerrain(terrain, { x, z }).height, "terrain height");
    const center = height(x, z), half = size / 2;
    const samples = [center, height(x - half, z - half), height(x + half, z - half),
      height(x - half, z + half), height(x + half, z + half)];
    const lo = Math.min(...samples), hi = Math.max(...samples);
    if ((level !== null && lo <= level) || Math.max(hi, elevation) - Math.min(lo, elevation) > maxRelief) return null;
    return center;
  };
}

function plots(config, originX, originZ) {
  const { seed, columns, rows, spacing, width, density, elevation, shore, pierLength } = config;
  const slots = [], regions = [], cells = [];
  const sample = groundSampler(config);
  const free = spacing - width, lotSize = free * 0.94, treeSize = Math.min(0.22 * spacing, free * 0.36);
  const reserve = (id, x, z, w, d) => regions.push({ id, position: [x, elevation, z], size: [w, d] });
  if (shore) {
    const bank = -originZ + Math.max(spacing * 0.2, width / 2);
    const depth = -originZ + width / 2 + pierLength - bank;
    reserve("water", 0, bank + depth / 2, -2 * originX + 1.2 * spacing, depth);
  }
  function tree(id, x, z) {
    const y = sample(x, z, treeSize);
    if (y === null) reserve("reserve-" + id, x, z, treeSize, treeSize);
    else slots.push({ id: "tree-" + id, position: [x, y, z], size: [treeSize, treeSize], yaw: 0, tags: ["tree"] });
  }
  // Rank blocks around a seeded center. Waterfront blocks face the quay.
  const rng = createSeededRandom(seed + ":district");
  const centerX = rng.next() * (columns - 2), centerZ = shore ? rows - 2 : rng.next() * (rows - 2);
  for (let row = 0; row < rows - 1; row++) for (let col = 0; col < columns - 1; col++) {
    const id = col + "-" + row, x = originX + (col + 0.5) * spacing, z = originZ + (row + 0.5) * spacing;
    const y = sample(x, z, lotSize);
    const waterfront = shore && row === rows - 2;
    const rank = Math.abs(col - centerX) + Math.abs(row - centerZ) + rng.next() - (waterfront ? columns : 0);
    if (y === null) reserve("reserve-" + id, x, z, free, free);
    else cells.push({ id, x, y, z, rank, waterfront });
  }
  const count = Math.round(cells.length * density);
  cells.sort((a, b) => a.rank - b.rank);
  for (const [index, { id, x, y, z, waterfront }] of cells.entries()) {
    if (index < count) {
      slots.push({ id: "lot-" + id, position: [x, y, z], size: [lotSize, lotSize], yaw: 0,
        tags: waterfront ? ["lot", "waterfront"] : ["lot"] });
    } else if (index === count && cells.length - count > 1) {
      reserve("commons-" + id, x, z, free, free);
    } else {
      const offset = free / 4, side = rng.next() < 0.5 ? -offset : offset;
      tree(id + "-a", x - offset, z - side);
      tree(id + "-b", x + offset, z + side);
    }
  }
  const fringe = createSeededRandom(seed + ":fringe");
  for (const sign of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      const x = -originX + (spacing * 0.6 + width / 2) / 2;
      tree((sign < 0 ? "west-" : "east-") + row, sign * x, originZ + (row + (fringe.next() - 0.5) * 0.12) * spacing);
    }
    if ((sign > 0 && shore) || spacing * 0.4 - width / 2 < treeSize) continue;
    for (let col = 0; col < columns - 1; col++) {
      const z = -originZ + (spacing * 0.4 + width / 2) / 2;
      tree((sign < 0 ? "north-" : "south-") + col, originX + (col + 0.25 + fringe.next() / 2) * spacing, sign * z);
    }
  }
  return { slots, regions };
}

export function worldLayout(input) {
  const config = options(input);
  const x = -(config.columns - 1) * config.spacing / 2, z = -(config.rows - 1) * config.spacing / 2;
  return { ...streets(config, x, z), ...plots(config, x, z) };
}

export const worldLayoutOperation = {
  id: "world.layout", method: "layout", version: "1", pure: true, execute: worldLayout,
  inputs: { seed: "integer", config: "object" },
  outputs: { slots: "array", paths: "array", navigation: "object", pavement: "array", regions: "array" },
};
