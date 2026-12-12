import { normalizeBufferLayout, bufferIndexFormatByteSize } from "../buffer/buffer-contracts.js";
import { requireMinimumInteger, requireNonemptyText } from "../../../foundation/contract-fields.js";

function numbers(values, width, label) {
  if (!Array.isArray(values) || !values.length || values.length % width) throw new TypeError("Invalid " + label + " length");
  return Array.from(values, value => {
    if (!Number.isFinite(value)) throw new TypeError("Invalid " + label + " value");
    return value;
  });
}

export function vertexLayout(input) {
  const layout = normalizeBufferLayout(input);
  if (layout.role !== "vertex") throw new TypeError("Expected vertex layout");
  const locations = layout.members.map(m => m.shaderLocation);
  if (locations.includes(null) || new Set(locations).size !== locations.length) throw new TypeError("Missing or repeated vertex location");
  return layout;
}

export function indexLayout(indices, vertexCount) {
  requireMinimumInteger(vertexCount, "vertexCount", { minimum: 1 });
  const values = numbers(indices, 3, "triangle index");
  let max = 0;
  for (const i of values) {
    if (!Number.isInteger(i) || i < 0 || i >= vertexCount || i > 0xffffffff) throw new RangeError("Index outside vertex buffer");
    max = Math.max(max, i);
  }
  const format = max <= 65535 ? "uint16" : "uint32";
  return { indices: values, format, sizeBytes: values.length * bufferIndexFormatByteSize(format) };
}

export function submesh({ first = 0, count, materialId }, total) {
  requireMinimumInteger(first, "first");
  requireMinimumInteger(count, "count", { minimum: 3 });
  requireMinimumInteger(total, "index count");
  if (first % 3 || count % 3 || first + count > total) throw new RangeError("Invalid triangle range");
  return { first, count, materialId: requireNonemptyText(materialId, "materialId") };
}

export function meshResource({id, positions, indices, submeshes = []}) {
  const data = numbers(positions, 3, "positions");
  const layout = indexLayout(indices, data.length / 3);
  if (!Array.isArray(submeshes)) throw new TypeError("Expected submesh array");
  const ranges = Array.from(submeshes, input => submesh(input, layout.indices.length));
  return { id: requireNonemptyText(id, "mesh ID"), positions: data, ...layout, submeshes: ranges };
}

export function validateGeometry(input) {
  try {
    const mesh = meshResource(input);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    mesh.positions.forEach((x,i) => {
      min[i%3] = Math.min(min[i%3], x);
      max[i%3] = Math.max(max[i%3], x);
    });
    return { ok: true, min, max, triangles: mesh.indices.length / 3 };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export function morphTarget(positions, deltas, weight) {
  const data = numbers(positions, 3, "positions");
  const offsets = numbers(deltas, 3, "morph deltas");
  if (offsets.length !== data.length || !Number.isFinite(weight)) throw new TypeError("Invalid morph target");
  return numbers(data.map((x,i) => x + weight * offsets[i]), 3, "morphed positions");
}

export function skinningBuffer(joints, weights, jointCount) {
  requireMinimumInteger(jointCount, "joint count", { minimum: 1 });
  const ids = numbers(joints, 4, "joints"), data = numbers(weights, 4, "weights");
  if (ids.length !== data.length || ids.some(x => !Number.isInteger(x) || x < 0 || x >= jointCount)) throw new RangeError("Invalid skinning joints");
  for (let i=0; i<data.length; i+=4) {
    const total = data[i]+data[i+1]+data[i+2]+data[i+3];
    if (!Number.isFinite(total) || total <= 0) throw new RangeError("Invalid weight sum");
    for (let j=i; j<i+4; j++) {
      if (data[j]<0) throw new RangeError("Negative weight");
      data[j] /= total;
    }
  }
  return { joints: ids, weights: data };
}

export function instanceGeometry(meshId, transforms) {
  const matrices = numbers(transforms, 16, "instance transforms");
  return { meshId: requireNonemptyText(meshId, "mesh ID"), count: matrices.length/16, transforms: matrices };
}

export function terrainGeometry({ id, columns, rows, heights, spacing = 1 }) {
  requireMinimumInteger(columns, "columns", { minimum: 2 });
  requireMinimumInteger(rows, "rows", { minimum: 2 });
  if (!Array.isArray(heights) || heights.length !== rows*columns || !Number.isFinite(spacing) || spacing <= 0) throw new RangeError("Invalid terrain grid");
  const positions = [], indices = [];
  for (let z=0; z<rows; z++) for (let x=0; x<columns; x++) {
    const i=z*columns+x;
    positions.push(x*spacing, heights[i], z*spacing);
    if (x+1<columns && z+1<rows) indices.push(i,i+columns,i+1,i+1,i+columns,i+columns+1);
  }
  return meshResource({ id, positions, indices });
}

// Finish range and precision checks before any provider allocates a buffer.
export function prepareMeshUpload(input) {
  const mesh = meshResource(input);
  const positions = new Float32Array(mesh.positions);
  if (!positions.every(Number.isFinite)) throw new RangeError("Vertex exceeds float32 range");
  const Index = mesh.format === "uint16" ? Uint16Array : Uint32Array;
  return {...mesh,positions,indices:new Index(mesh.indices),vertexBytes:positions.byteLength};
}
