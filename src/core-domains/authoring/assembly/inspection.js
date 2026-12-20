import { transformPoint } from "../contracts/transforms.js";
import { authoringError as error, hash } from "../contracts/value.js";
import { triangulateAuthoringPolygon } from "../mesh/geometry.js";
import { signedMeshVolume } from "../mesh/solid.js";
import { meshEdges } from "../mesh/topology.js";

// Compare included base meshes after parent transforms. Material differences
// are intentionally ignored. Treat matches as review findings, never deletes.
export function inspectAssemblyGeometry(assembly, readMesh) {
  const seen = new Map(),
    coincident = [],
    orientation = [],
    excluded = [];
  let triangles = 0,
    instances = 0;
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const node of assembly.nodes) {
    if (!node.included || !node.meshId) continue;
    if (
      node.skinId ||
      node.shapeId ||
      node.rigId ||
      node.animationIds?.length
    ) {
      excluded.push(node.id);
      continue;
    }
    const mesh = readMesh(node.meshId);
    const points = new Map();
    const position = (id) => {
      if (!points.has(id)) {
        const p = transformPoint(node.worldMatrix, vertices.get(id)).map(
          (x) => x * assembly.units.metersPerUnit,
        );
        for (let j = 0; j < 3; j++) {
          min[j] = Math.min(min[j], p[j]);
          max[j] = Math.max(max[j], p[j]);
        }
        points.set(id, p);
      }
      return points.get(id);
    };
    const vertices = new Map(mesh.vertices.map((v) => [v.id, v.position]));
    const surface = [];
    for (const face of mesh.faces) {
      const ids = face.vertices;
      const local = ids.map((id) => vertices.get(id));
      const tris =
        ids.length === 3
          ? [[0, 1, 2]]
          : triangulateAuthoringPolygon(local).triangles;
      for (const tri of tris) {
        if (++triangles > 2000000)
          throw error(
            "AUTHORING_INSPECTION_BUDGET",
            "Static inspection exceeds two million triangles.",
          );
        surface.push(
          tri
            .map((i) => position(ids[i]).join(","))
            .sort()
            .join("|"),
        );
      }
    }
    if (!surface.length) continue;
    instances++;
    const key = hash(surface.sort());
    if (seen.has(key))
      coincident.push({ first: seen.get(key), duplicate: node.id });
    else seen.set(key, node.id);
    const closed = Array.from(meshEdges(mesh).values()).every(
      (e) => e.uses.length === 2,
    );
    const volume = closed ? signedMeshVolume(mesh) : null;
    orientation.push({
      nodeId: node.id,
      meshId: node.meshId,
      closed,
      localSignedVolume: volume,
    });
  }
  return {
    instances,
    triangles,
    excluded,
    coincident,
    orientation,
    boundsMeters: instances
      ? { min, max, size: max.map((x, j) => x - min[j]) }
      : null,
  };
}
