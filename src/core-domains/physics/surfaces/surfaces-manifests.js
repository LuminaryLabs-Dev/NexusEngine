import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:surfaces";
const requires = ["n:physics", "physics:ground-query","physics:world","physics:collider-registry"];
const proofReferences = ["tests/core-domains/core-surface-frame-scene.mjs", "tests/core-domains/core-physics-foundations-integration.mjs"];

export const PHYSICS_SURFACES_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "ground-contact-kit", domainPath, apiName: "physicsGroundContact",
    responsibility: "Probe downward for support within reach.",
    provides: ["n:physics:surfaces", "physics:ground-contact"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/ground-contact-kit/index.js",
    exportName: "createGroundContactKit", publicSubpath: "./domains/physics/surfaces/ground-contact"
  }),
  atomicKit({
    stateless: true, id: "slope-contact-kit", domainPath, apiName: "physicsSlopeContact",
    responsibility: "Measure walkable slope relative to world up.",
    provides: ["physics:slope-contact"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/slope-contact-kit/index.js",
    exportName: "createSlopeContactKit", publicSubpath: "./domains/physics/surfaces/slope-contact"
  }),
  atomicKit({
    stateless: true, id: "terrain-collision-kit", domainPath, apiName: "physicsTerrainCollision",
    responsibility: "Adapt a World terrain sample to a support contact.",
    provides: ["physics:terrain-collision"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/terrain-collision-kit/index.js",
    exportName: "createTerrainCollisionKit", publicSubpath: "./domains/physics/surfaces/terrain-collision"
  }),
  atomicKit({
    stateless: true, id: "heightfield-collision-kit", domainPath, apiName: "physicsHeightfieldCollision",
    responsibility: "Interpolate a triangulated heightfield cell.",
    provides: ["physics:heightfield-collision"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/heightfield-collision-kit/index.js",
    exportName: "createHeightfieldCollisionKit", publicSubpath: "./domains/physics/surfaces/heightfield-collision"
  }),
  atomicKit({
    stateless: true, id: "mesh-surface-contact-kit", domainPath, apiName: "physicsMeshSurfaceContact",
    responsibility: "Find the highest triangle beneath a point.",
    provides: ["physics:mesh-surface-contact"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/mesh-surface-contact-kit/index.js",
    exportName: "createMeshSurfaceContactKit", publicSubpath: "./domains/physics/surfaces/mesh-surface-contact"
  }),
  atomicKit({
    stateless: true, id: "water-contact-kit", domainPath, apiName: "physicsWaterContact",
    responsibility: "Compute submerged height from World water samples.",
    provides: ["physics:water-contact"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/water-contact-kit/index.js",
    exportName: "createWaterContactKit", publicSubpath: "./domains/physics/surfaces/water-contact"
  }),
  atomicKit({
    stateless: true, id: "buoyancy-query-kit", domainPath, apiName: "physicsBuoyancyQuery",
    responsibility: "Evaluate displaced fluid lift.",
    provides: ["physics:buoyancy-query"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/buoyancy-query-kit/index.js",
    exportName: "createBuoyancyQueryKit", publicSubpath: "./domains/physics/surfaces/buoyancy-query"
  }),
  atomicKit({
    stateless: true, id: "drag-response-kit", domainPath, apiName: "physicsDragResponse",
    responsibility: "Damp motion relative to a fluid current.",
    provides: ["physics:drag-response"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/drag-response-kit/index.js",
    exportName: "createDragResponseKit", publicSubpath: "./domains/physics/surfaces/drag-response"
  }),
  atomicKit({
    stateless: true, id: "surface-classification-kit", domainPath, apiName: "physicsSurfaceClassification",
    responsibility: "Classify terrain support and immersion.",
    provides: ["physics:surface-classification"], proofReferences,
    module: "./src/core-domains/physics/surfaces/kits/surface-classification-kit/index.js",
    exportName: "createSurfaceClassificationKit", publicSubpath: "./domains/physics/surfaces/surface-classification"
  }),
]);

export const physicsSurfacesSubdomainManifest = domainNode({
  id: "physics-surfaces-domain", domainPath, parentDomainPath: "n:physics",
  label: "Physics Surfaces", responsibility: "Surface interaction and fluid response.",
  owns: ["Surface interaction and fluid response"], forbiddenResponsibilities: ["world generation and water simulation"],
  requires, provides: PHYSICS_SURFACES_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
