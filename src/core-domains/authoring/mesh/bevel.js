import { convexPlanes, intersectPlanes } from "./convex.js";
import { vadd, vsub, vdot, vunit } from "./vectors.js";
import {
  authoringError as error,
  requireNumber,
  requireText,
} from "../contracts/value.js";
// Plane intersections implement a flat chamfer of selected edges on a convex solid.
export function bevelConvexAuthoringMesh(
  mesh,
  edges,
  { width = 0.1, selectedEdges = null, prefix = "bevel" } = {},
) {
  requireNumber(width, "bevel width", 1e-6, 1e6);
  requireText(prefix, "bevel prefix");
  if (mesh.attributes.length)
    throw error(
      "AUTHORING_ATTRIBUTE_CONFLICT",
      "Convex bevel must precede attribute authoring; this profile does not invent UVs, weights or material boundaries.",
    );
  if ([...edges.values()].some((e) => e.uses.length !== 2))
    throw error(
      "AUTHORING_UNSUPPORTED_BEVEL",
      "Bevel requires a closed convex polyhedron.",
    );
  const { byVertex, planes } = convexPlanes(mesh, "AUTHORING_UNSUPPORTED_BEVEL");
  const facePlanes = new Map(planes.map((p) => [p.id, p])),
    chosen = selectedEdges ?? [...edges.keys()];
  if (
    !Array.isArray(chosen) ||
    !chosen.length ||
    new Set(chosen).size !== chosen.length
  )
    throw error("AUTHORING_INVALID_SELECTION", "Select unique edges.");
  for (const id of chosen) {
    const e = edges.get(id);
    if (!e) throw error("AUTHORING_ELEMENT_MISSING", "Bevel edge missing.");
    const a = facePlanes.get(e.uses[0].face),
      b = facePlanes.get(e.uses[1].face);
    if (vdot(a.normal, b.normal) > 1 - 1e-8)
      throw error(
        "AUTHORING_UNSUPPORTED_BEVEL",
        "Coplanar edges cannot be bevelled.",
      );
    if (
      width >=
      Math.hypot(...vsub(byVertex.get(e.a), byVertex.get(e.b))) * 0.49
    )
      throw error(
        "AUTHORING_BEVEL_WIDTH",
        "Width exceeds the supported edge profile.",
      );
    const normal = vunit(vadd(a.normal, b.normal));
    planes.push({
      id: `${prefix}:edge:${id}`,
      normal,
      w: vdot(normal, byVertex.get(e.a)) - width,
    });
  }
  if (planes.length > 64)
    throw error(
      "AUTHORING_BEVEL_BUDGET",
      "Convex bevel supports at most 64 source and chamfer planes.",
    );
  return intersectPlanes(planes, prefix);
}
