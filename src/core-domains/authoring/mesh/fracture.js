import { normalizeAuthoringMesh } from "./geometry.js";
import { meshEdges } from "./topology.js";
import { convexPlanes, intersectPlanes } from "./convex.js";
import { vadd, vsub, vmul, vdot, vcross, vunit } from "./vectors.js";
import { requireNumber, requireInteger, vector } from "../contracts/value.js";

function centroid(mesh) {
  return vmul(mesh.vertices.reduce((a,v) => vadd(a, v.position), [0,0,0]), 1 / mesh.vertices.length);
}

// Partition a closed convex source with seeded Voronoi cells. The hit radius
// bounds the sites and the plane of the hit determines the main crack axes.
export function fractureSolid({ region, strength }, settings, random) {
  const { source, fragments = 8, toughness = 1, separation = 0 } = settings ?? {};
  requireNumber(strength, "energy", 0, 1e12);
  requireNumber(toughness, "toughness", 1e-9, 1e12);
  requireInteger(fragments, "fragment limit", 2, 24);
  requireNumber(separation, "separation", 0, 0.5);
  const center = vector(region.center), axis = vunit(vector(region.normal));
  requireNumber(region.radius, "radius", 1e-5, 1e9);
  const mesh = normalizeAuthoringMesh(source);
  if (mesh.attributes.length || mesh.vertices.length < 4 || mesh.faces.length > 128 ||
      mesh.vertices.length > 512 || [...meshEdges(mesh).values()].some(e => e.uses.length !== 2))
    throw TypeError("Fracture requires a closed convex solid without authored attributes");
  const { planes } = convexPlanes(mesh, "AUTHORING_UNSUPPORTED_FRACTURE");
  const sides = planes.filter((p, i) => !planes.slice(0, i).some(q =>
    Math.abs(q.w - p.w) < 1e-8 && vdot(p.normal, q.normal) > 1 - 1e-10));
  const count = Math.min(fragments, 1 + Math.floor(strength / toughness));
  if (sides.length < 4 || sides.length + count - 1 > 64 ||
      sides.some(p => vdot(center, p.normal) > p.w + 1e-7))
    throw RangeError("Impact center must lie on or inside the solid (64-plane budget per cell)");
  if (count === 1) return { pieces: [{ mesh, translation: [0,0,0], scale: 1 }] };
  const u = vunit(vcross(axis, Math.abs(axis[0]) < 0.8 ? [1,0,0] : [0,1,0]));
  const v = vcross(axis, u);
  const offset = random.next() * 2 * Math.PI;
  const origin = vadd(center, vmul(vsub(centroid(mesh), center), 0.12));
  const sites = Array.from({ length: count }, (_, i) => {
    const angle = offset + (i + random.next() * 0.64) * 2 * Math.PI / count;
    const direction = vunit(vadd(vadd(vmul(u, Math.cos(angle)), vmul(v, Math.sin(angle))),
      vmul(axis, (random.next() - 0.5) * 0.18)));
    let reach = region.radius;
    for (const p of sides) {
      const k = vdot(p.normal, direction);
      if (k > 1e-10) reach = Math.min(reach, (p.w - vdot(origin, p.normal)) / k);
    }
    return vadd(origin, vmul(direction, reach * (0.25 + 0.66 * random.next())));
  });
  const pieces = sites.map((a,i) => {
    const cell = sides.map((p,k) => ({...p, id: "face-" + k}));
    for (const [j,b] of sites.entries()) if (i !== j) {
      const normal = vunit(vsub(b, a));
      cell.push({ id: "cut-" + j, normal, w: vdot(normal, vmul(vadd(a,b), 0.5)) });
    }
    const fragment = intersectPlanes(cell, "part-" + i, true);
    if (fragment.vertices.length < 4 || [...meshEdges(fragment).values()].some(e => e.uses.length !== 2))
      throw RangeError("Unresolved fracture cell");
    // Uniform contraction about each centroid opens a controllable seam.
    return { mesh: fragment, translation: vmul(centroid(fragment), separation), scale: 1 - separation };
  });
  return { pieces };
}

export const fractureOperation = {
  id: "geometry.fracture", version: "1", pure: true,
  inputs: { region: "object", strength: "number", seed: "integer" }, outputs: { mesh: "object" },
  optionalInputs: { source: "object", fragments: "integer", separation: "number", toughness: "number" },
  execute: ({ region, strength, seed, ...overrides }, run) =>
    ({ mesh: fractureSolid({ region, strength }, { ...run.context.geometry, ...overrides }, run.random) }),
};
