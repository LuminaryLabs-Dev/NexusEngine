import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:integration";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_INTEGRATION_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "spatial-transform-sync-kit", domainPath, apiName: "physicsSpatialTransformSync", provides: ["n:physics:integration", "physics:spatial-transform-sync"],
    responsibility: "Separate scale and local rotation, compose local collider offsets and return one detached world pose per target.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-spatial.mjs"],
    module: "./src/core-domains/physics/integration/kits/spatial-transform-sync-kit/index.js", exportName: "createSpatialTransformSyncKit",
    publicSubpath: "./domains/physics/integration/spatial-transform-sync"
  }),
  atomicKit({
    stateless: true, id: "object-shape-sync-kit", domainPath, apiName: "physicsObjectShapeSync", provides: ["physics:object-shape-sync"],
    responsibility: "Resolve explicit root and part references, verify the provider and content, derive local attachment plans and reuse equivalent shape IDs.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-object.mjs"],
    module: "./src/core-domains/physics/integration/kits/object-shape-sync-kit/index.js", exportName: "createObjectShapeSyncKit",
    publicSubpath: "./domains/physics/integration/object-shape-sync"
  }),
  atomicKit({
    stateless: true, id: "actor-body-sync-kit", domainPath, apiName: "physicsActorBodySync", provides: ["physics:actor-body-sync"],
    responsibility: "Map distinct actor, optional object and body IDs. Validate current records, status and generation on every use.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-actor.mjs"],
    module: "./src/core-domains/physics/integration/kits/actor-body-sync-kit/index.js", exportName: "createActorBodySyncKit",
    publicSubpath: "./domains/physics/integration/actor-body-sync"
  }),
  atomicKit({
    stateless: true, id: "motion-intent-sync-kit", domainPath, apiName: "physicsMotionIntentSync", provides: ["physics:motion-intent-sync"],
    responsibility: "Validate explicit IDs, sequence and target binding. Translate object vectors to arrays and sort deterministically.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-motion.mjs"],
    module: "./src/core-domains/physics/integration/kits/motion-intent-sync-kit/index.js", exportName: "createMotionIntentSyncKit",
    publicSubpath: "./domains/physics/integration/motion-intent-sync"
  }),
  atomicKit({
    stateless: true, id: "world-surface-sync-kit", domainPath, apiName: "physicsWorldSurfaceSync", provides: ["physics:world-surface-sync"],
    responsibility: "Use the explicit world link and frame, map normal and signed distance, select eligible support once.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-world.mjs"],
    module: "./src/core-domains/physics/integration/kits/world-surface-sync-kit/index.js", exportName: "createWorldSurfaceSyncKit",
    publicSubpath: "./domains/physics/integration/world-surface-sync"
  }),
  atomicKit({
    stateless: true, id: "terrain-collider-sync-kit", domainPath, apiName: "physicsTerrainColliderSync", provides: ["physics:terrain-collider-sync"],
    responsibility: "Plan content-keyed static shapes, place their origins once, sample the prepared triangles, reconcile owned collider and proxy records.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-terrain.mjs"],
    module: "./src/core-domains/physics/integration/kits/terrain-collider-sync-kit/index.js", exportName: "createTerrainColliderSyncKit",
    publicSubpath: "./domains/physics/integration/terrain-collider-sync"
  }),
  atomicKit({
    stateless: true, id: "physics-output-state-kit", domainPath, apiName: "physicsOutputState", provides: ["physics:output-state"],
    responsibility: "Join solver, body receipt and lifecycle step, canonicalize ordering, reject mismatched revisions and keep output bounded.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-output.mjs"],
    module: "./src/core-domains/physics/integration/kits/physics-output-state-kit/index.js", exportName: "createPhysicsOutputStateKit",
    publicSubpath: "./domains/physics/integration/physics-output-state"
  }),
]);

export const physicsIntegrationSubdomainManifest = domainNode({
  id: "physics-integration-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Integration",
  responsibility: "Bind World and Simulation inputs and publish committed Physics frames.", owns: ["Bind World and Simulation inputs and publish committed Physics frames."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_INTEGRATION_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
