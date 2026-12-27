import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:queries";
const requires = ["n:physics", "physics:narrow-phase", "physics:collider-registry"];
const proofReferences = ["tests/core-domains/core-physics-queries.mjs"];

export const PHYSICS_QUERIES_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "raycast-kit", domainPath, apiName: "physicsRaycast",
    responsibility: "Return the first hit on a finite ray.",
    provides: ["n:physics:queries", "physics:raycast"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/raycast-kit/index.js",
    exportName: "createRaycastKit", publicSubpath: "./domains/physics/queries/raycast"
  }),
  atomicKit({
    stateless: true, id: "multi-raycast-kit", domainPath, apiName: "physicsMultiRaycast",
    responsibility: "Sort every ray hit by distance and collider identity.",
    provides: ["physics:multi-raycast"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/multi-raycast-kit/index.js",
    exportName: "createMultiRaycastKit", publicSubpath: "./domains/physics/queries/multi-raycast"
  }),
  atomicKit({
    stateless: true, id: "shapecast-kit", domainPath, apiName: "physicsShapecast",
    responsibility: "Cast a sphere over a finite ray.",
    provides: ["physics:shapecast"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/shapecast-kit/index.js",
    exportName: "createShapecastKit", publicSubpath: "./domains/physics/queries/shapecast"
  }),
  atomicKit({
    stateless: true, id: "sweep-query-kit", domainPath, apiName: "physicsSweepQuery",
    responsibility: "Sweep a sphere between endpoints.",
    provides: ["physics:sweep-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/sweep-query-kit/index.js",
    exportName: "createSweepQueryKit", publicSubpath: "./domains/physics/queries/sweep-query"
  }),
  atomicKit({
    stateless: true, id: "overlap-query-kit", domainPath, apiName: "physicsOverlapQuery",
    responsibility: "Intersect a query volume against scene shapes.",
    provides: ["physics:overlap-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/overlap-query-kit/index.js",
    exportName: "createOverlapQueryKit", publicSubpath: "./domains/physics/queries/overlap-query"
  }),
  atomicKit({
    stateless: true, id: "point-query-kit", domainPath, apiName: "physicsPointQuery",
    responsibility: "Select colliders containing a world point.",
    provides: ["physics:point-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/point-query-kit/index.js",
    exportName: "createPointQueryKit", publicSubpath: "./domains/physics/queries/point-query"
  }),
  atomicKit({
    stateless: true, id: "closest-point-query-kit", domainPath, apiName: "physicsClosestPointQuery",
    responsibility: "Locate the nearest point on a solid.",
    provides: ["physics:closest-point-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/closest-point-query-kit/index.js",
    exportName: "createClosestPointQueryKit", publicSubpath: "./domains/physics/queries/closest-point-query"
  }),
  atomicKit({
    stateless: true, id: "distance-query-kit", domainPath, apiName: "physicsDistanceQuery",
    responsibility: "Measure distance from a point to the nearest solid.",
    provides: ["physics:distance-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/distance-query-kit/index.js",
    exportName: "createDistanceQueryKit", publicSubpath: "./domains/physics/queries/distance-query"
  }),
  atomicKit({
    stateless: true, id: "visibility-query-kit", domainPath, apiName: "physicsVisibilityQuery",
    responsibility: "Check a finite segment for occlusion.",
    provides: ["physics:visibility-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/visibility-query-kit/index.js",
    exportName: "createVisibilityQueryKit", publicSubpath: "./domains/physics/queries/visibility-query"
  }),
  atomicKit({
    stateless: true, id: "ground-query-kit", domainPath, apiName: "physicsGroundQuery",
    responsibility: "Probe downward for the nearest ground hit.",
    provides: ["physics:ground-query"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/ground-query-kit/index.js",
    exportName: "createGroundQueryKit", publicSubpath: "./domains/physics/queries/ground-query"
  }),
  atomicKit({
    stateless: true, id: "query-filter-kit", domainPath, apiName: "physicsQueryFilter",
    responsibility: "Select colliders by layer, exclusion and sensor policy.",
    provides: ["physics:query-filter"], proofReferences,
    module: "./src/core-domains/physics/queries/kits/query-filter-kit/index.js",
    exportName: "createQueryFilterKit", publicSubpath: "./domains/physics/queries/query-filter"
  }),
]);

export const physicsQueriesSubdomainManifest = domainNode({
  id: "physics-queries-domain", domainPath, parentDomainPath: "n:physics",
  label: "Physics Queries", responsibility: "Deterministic spatial queries over collider poses.",
  owns: ["Deterministic spatial queries over collider poses"], forbiddenResponsibilities: ["world mutation or provider ownership"],
  requires, provides: PHYSICS_QUERIES_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
