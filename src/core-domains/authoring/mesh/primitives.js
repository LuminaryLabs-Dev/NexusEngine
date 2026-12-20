import { signedMeshVolume } from "./solid.js";
import { primitiveFields } from "../contracts/tool-schema.js";
import { normalizeAuthoringMesh, createAuthoringCube } from "./geometry.js";
import {
  authoringError as error,
  requireFields,
  requireInteger,
  requireNumber,
} from "../contracts/value.js";
const tau = 2 * Math.PI;
export function createAuthoringPrimitive(input) {
  const type = input?.type;
  const fields = typeof type === "string" && primitiveFields(type);
  if (!fields)
    throw error("AUTHORING_UNSUPPORTED_PRIMITIVE", "Unknown primitive type.");
  requireFields(input, fields, type);
  if (Object.values(input).includes(null))
    throw error("AUTHORING_INVALID_INPUT", "Primitive fields cannot be null.");
  if (type === "loft")
    return loftSections({
      rings: input.sections,
      closed: input.closed,
      bevel: input.bevel,
    });
  if (type === "branchPlate") {
    const { type: shape, ...options } = input;
    return branchPlate(options);
  }
  if (type === "box") {
    const size = requireNumber(input.size ?? 2, "size", 1e-6, 1e9);
    const axes = ["width", "height", "depth"].map((key) =>
      requireNumber(input[key] ?? size, key, 1e-6, 1e9),
    );
    const cube = createAuthoringCube({ size: 1 });
    return normalizeAuthoringMesh({
      ...cube,
      vertices: cube.vertices.map((v) => ({
        ...v,
        position: v.position.map((n, i) => n * axes[i]),
      })),
    });
  }
  const vertices = [],
    faces = [];
  const vertex = (p) => {
    const id = `v${vertices.length}`;
    vertices.push({ id, position: p });
    return id;
  };
  const face = (ids) => faces.push({ id: `f${faces.length}`, vertices: ids });
  const size = requireNumber(input.size ?? 2, "size", 1e-6, 1e9);
  const radius = requireNumber(input.radius ?? 1, "radius", 1e-6, 1e9);
  const segments = requireInteger(input.segments ?? 32, "segments", 3, 512);
  const rings = requireInteger(input.rings ?? 16, "rings", 3, 512);
  if (
    (type === "torus" && rings * segments > 100000) ||
    (type === "sphere" && (rings - 1) * segments + 2 > 100000)
  )
    throw error("AUTHORING_MESH_BUDGET", "Primitive exceeds 100000 vertices.");
  if (type === "plane" || type === "grid") {
    const x = requireInteger(input.widthSegments ?? 1, "widthSegments", 1, 512),
      z = requireInteger(input.depthSegments ?? 1, "depthSegments", 1, 512);
    if ((x + 1) * (z + 1) > 100000)
      throw error(
        "AUTHORING_MESH_BUDGET",
        "Grid exceeds 100000 source vertices.",
      );
    for (let j = 0; j <= z; j++)
      for (let i = 0; i <= x; i++)
        vertex([(i / x - 0.5) * size, 0, (j / z - 0.5) * size]);
    for (let j = 0; j < z; j++)
      for (let i = 0; i < x; i++) {
        const a = j * (x + 1) + i;
        face([a, a + x + 1, a + x + 2, a + 1].map((n) => `v${n}`));
      }
  } else if (type === "disc" || type === "circle") {
    // Circle is a filled polygon boundary; wire curves belong to Curve.
    for (let i = 0; i < segments; i++)
      vertex([
        radius * Math.cos((tau * i) / segments),
        0,
        -radius * Math.sin((tau * i) / segments),
      ]);
    face(vertices.map((v) => v.id));
  } else if (type === "cylinder" || type === "cone") {
    const height = requireNumber(input.height ?? 2, "height", 1e-6, 1e9),
      top = requireNumber(
        input.topRadius ?? (type === "cone" ? 0 : radius),
        "topRadius",
        0,
        1e9,
      );
    const bottom = Array.from({ length: segments }, (_, i) =>
      vertex([
        radius * Math.cos((tau * i) / segments),
        -height / 2,
        radius * Math.sin((tau * i) / segments),
      ]),
    );
    const upper =
      top === 0
        ? [vertex([0, height / 2, 0])]
        : Array.from({ length: segments }, (_, i) =>
            vertex([
              top * Math.cos((tau * i) / segments),
              height / 2,
              top * Math.sin((tau * i) / segments),
            ]),
          );
    face(bottom);
    if (top > 0) face([...upper].reverse());
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      face(
        top === 0
          ? [bottom[j], bottom[i], upper[0]]
          : [bottom[j], bottom[i], upper[i], upper[j]],
      );
    }
  } else if (type === "sphere") {
    const north = vertex([0, radius, 0]),
      rows = [];
    for (let j = 1; j < rings; j++)
      rows.push(
        Array.from({ length: segments }, (_, i) => {
          const phi = (Math.PI * j) / rings,
            a = (tau * i) / segments;
          return vertex([
            radius * Math.sin(phi) * Math.cos(a),
            radius * Math.cos(phi),
            radius * Math.sin(phi) * Math.sin(a),
          ]);
        }),
      );
    const south = vertex([0, -radius, 0]);
    for (let i = 0; i < segments; i++) {
      const k = (i + 1) % segments;
      face([north, rows[0][k], rows[0][i]]);
      face([south, rows.at(-1)[i], rows.at(-1)[k]]);
    }
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < segments; i++) {
        const k = (i + 1) % segments;
        face([rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]]);
      }
  } else if (type === "torus") {
    const minor = requireNumber(
      input.minorRadius ?? 0.35,
      "minorRadius",
      1e-6,
      radius * 0.999999,
    );
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < segments; i++) {
        const u = (tau * i) / segments,
          v = (tau * j) / rings;
        vertex([
          (radius + minor * Math.cos(v)) * Math.cos(u),
          minor * Math.sin(v),
          (radius + minor * Math.cos(v)) * Math.sin(u),
        ]);
      }
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < segments; i++) {
        const k = (i + 1) % segments,
          l = (j + 1) % rings;
        face([
          `v${j * segments + i}`,
          `v${l * segments + i}`,
          `v${l * segments + k}`,
          `v${j * segments + k}`,
        ]);
      }
  } else
    throw error(
      "AUTHORING_UNSUPPORTED_PRIMITIVE",
      `Unknown primitive ${type}.`,
    );
  if ((type === "sphere" || type === "torus") && input.height !== undefined) {
    const height = requireNumber(input.height, "height", 1e-6, 1e9);
    const half = vertices.reduce(
      (max, v) => Math.max(max, Math.abs(v.position[1])),
      0,
    );
    for (const v of vertices) v.position[1] *= height / (2 * half);
  }
  return normalizeAuthoringMesh({ vertices, faces, attributes: [] });
}

// Rings are ordered in XZ, looking down the Y axis. A closed profile
// connects the last section to the first, leaving the bore open.
export function loftSections(options = {}) {
  requireFields(options, ["rings", "closed", "bevel"], "loftSections");
  const { rings, closed = false, bevel = 0 } = options;
  if (!Array.isArray(rings) || rings.length < 2 || typeof closed !== "boolean")
    throw error("AUTHORING_INVALID_INPUT", "Two or more rings required.");
  const n = rings[0]?.length;
  requireInteger(n, "section size", 3, 512);
  requireNumber(bevel, "end chamfer", 0, 0.45);
  if (
    (closed && (bevel || rings.length < 3)) ||
    (rings.length + 2) * n > 100000
  )
    throw error(
      "AUTHORING_INVALID_INPUT",
      "Invalid closed profile or vertex budget.",
    );
  let rows = rings.map((row) => {
    if (!Array.isArray(row) || row.length !== n)
      throw error("AUTHORING_INVALID_INPUT", "Mismatched ring size.");
    return row.map((p) => {
      if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite))
        throw error("AUTHORING_INVALID_INPUT", "Expected finite XYZ.");
      return p.slice();
    });
  });
  if (bevel) {
    const rim = (row, next) => {
      const center = [0, 1, 2].map((k) =>
        row.reduce((a, p) => a + p[k] / n, 0),
      );
      const mix = (target) =>
        row.map((p, i) => p.map((v, k) => v + (target(i)[k] - v) * bevel));
      return [mix(() => center), mix((i) => next[i])];
    };
    rows = [
      ...rim(rows[0], rows[1]),
      ...rows.slice(1, -1),
      ...rim(rows.at(-1), rows.at(-2)).reverse(),
    ];
  }
  const vertices = rows
      .flat()
      .map((position, i) => ({ id: "v" + i, position })),
    faces = [];
  const face = (ids) =>
    faces.push({ id: "f" + faces.length, vertices: ids.map((i) => "v" + i) });
  if (!closed) {
    face(rows[0].map((_, i) => i));
    face(rows.at(-1).map((_, i) => vertices.length - 1 - i));
  }
  for (let j = 0; j < rows.length - (closed ? 0 : 1); j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n),
        c = (a + n) % vertices.length,
        d = (b + n) % vertices.length;
      face([a, c, d]);
      face([a, d, b]);
    }
  // Only generated geometry has no authored corner attributes to reorder.
  const volume = signedMeshVolume({ vertices, faces });
  if (!Number.isFinite(volume) || volume === 0)
    throw error("AUTHORING_INVALID_INPUT", "Loft must enclose nonzero volume.");
  if (volume < 0) for (const f of faces) f.vertices.reverse();
  return normalizeAuthoringMesh({ vertices, faces, attributes: [] });
}

// A planar branched plate, made as one connected solid with a common web.
export function branchPlate(options = {}) {
  requireFields(
    options,
    ["count", "width", "depth", "height", "web", "gap"],
    "branchPlate",
  );
  const {
    count = 2,
    width = 1,
    depth = 0.1,
    height = 1,
    web = 0.35,
    gap = 0.4,
  } = options;
  requireInteger(count, "branches", 2, 64);
  for (const x of [width, depth, height]) requireNumber(x, "extent", 1e-5, 1e6);
  requireNumber(web, "web fraction", 0.01, 0.99);
  requireNumber(gap, "gap fraction", 0.01, 0.99);
  const step = width / (count - gap),
    outline = [
      [0, 0],
      [width, 0],
      [width, height],
    ];
  for (let i = count - 1; i > 0; i--) {
    const x = i * step;
    outline.push(
      [x, height],
      [x, web * height],
      [x - step * gap, web * height],
      [x - step * gap, height],
    );
  }
  outline.push([0, height]);
  return loftSections({
    rings: [-1, 1].map((side) =>
      outline.map(([x, y]) => [
        x - width / 2,
        (side * depth) / 2,
        y - height / 2,
      ]),
    ),
  });
}
