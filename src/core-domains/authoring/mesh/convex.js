import {
  normalizeAuthoringMesh,
  triangulateAuthoringPolygon,
} from "./geometry.js";
import { vadd, vsub, vmul, vdot, vcross, vunit } from "./vectors.js";
import { authoringError as error } from "../contracts/value.js";

// Shared half-space construction for planar bevels and solid partitions.
export function convexPlanes(mesh, code) {
  const byVertex = new Map(mesh.vertices.map((v) => [v.id, v.position])),
    planes = mesh.faces.map((f) => {
      const points = f.vertices.map((id) => byVertex.get(id)),
        tri = triangulateAuthoringPolygon(points).triangles[0],
        normal = vunit(
          vcross(
            vsub(points[tri[1]], points[tri[0]]),
            vsub(points[tri[2]], points[tri[0]]),
          ),
        ),
        w = vdot(normal, points[0]);
      if (points.some((p) => Math.abs(vdot(normal, p) - w) > 1e-7))
        throw error(
          code,
          "Convex faces must be planar.",
        );
      return { id: f.id, normal, w };
    });
  for (const plane of planes)
    if (
      mesh.vertices.some((v) => vdot(plane.normal, v.position) > plane.w + 1e-7)
    )
      throw error(
        code,
        "Source must be convex with outward winding.",
      );
  return { byVertex, planes };
}

export function intersectPlanes(planes, prefix, allowRedundant = false) {
  const points = [],
    epsilon = 1e-7;
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++)
      for (let k = j + 1; k < planes.length; k++) {
        const a = planes[i],
          b = planes[j],
          c = planes[k],
          cross = vcross(b.normal, c.normal),
          det = vdot(a.normal, cross);
        if (Math.abs(det) < 1e-10) continue;
        const p = vmul(
          vadd(
            vadd(vmul(cross, a.w), vmul(vcross(c.normal, a.normal), b.w)),
            vmul(vcross(a.normal, b.normal), c.w),
          ),
          1 / det,
        );
        if (
          planes.some((plane) => vdot(plane.normal, p) > plane.w + epsilon) ||
          points.some((q) => Math.hypot(...vsub(p, q)) < epsilon)
        )
          continue;
        points.push(p);
      }
  const vertices = points.map((position, i) => ({
      id: `${prefix}:v${i}`,
      position,
    })),
    faces = [];
  for (const plane of planes) {
    const ids = vertices.filter(
      (v) => Math.abs(vdot(plane.normal, v.position) - plane.w) < epsilon * 2,
    );
    if (ids.length < 3 && allowRedundant) continue;
    if (ids.length < 3)
      throw error(
        "AUTHORING_BEVEL_WIDTH",
        "Width removes a source or chamfer face.",
      );
    const center = vmul(
        ids.reduce((n, v) => vadd(n, v.position), [0, 0, 0]),
        1 / ids.length,
      ),
      axis = vunit(vsub(ids[0].position, center)),
      tangent = vcross(plane.normal, axis);
    ids.sort(
      (a, b) =>
        Math.atan2(
          vdot(vsub(a.position, center), tangent),
          vdot(vsub(a.position, center), axis),
        ) -
        Math.atan2(
          vdot(vsub(b.position, center), tangent),
          vdot(vsub(b.position, center), axis),
        ),
    );
    faces.push({ id: plane.id, vertices: ids.map((v) => v.id) });
  }
  return normalizeAuthoringMesh({ vertices, faces, attributes: [] });
}
