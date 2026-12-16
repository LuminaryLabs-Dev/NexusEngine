import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:integration";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_INTEGRATION_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "spatial-transform-sync-kit", domainPath, apiName: "physicsSpatialTransformSync",
    requires: ["n:physics", "spatial:transform", "spatial:quaternion-math", "physics:body-pose", "physics:collider-pose"], provides: ["n:physics:integration", "physics:spatial-transform-sync"],
    responsibility: "Separate scale and local rotation, compose local collider offsets and return one detached world pose per target.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-spatial.mjs"],
    module: "./src/core-domains/physics/integration/kits/spatial-transform-sync-kit/index.js", exportName: "createSpatialTransformSyncKit",
    publicSubpath: "./domains/physics/integration/spatial-transform-sync"
  }),
  atomicKit({
    id: "object-shape-sync-kit", domainPath, apiName: "physicsObjectShapeSync",
    requires: ["n:physics", "object:registry", "physics:shape-validation", "physics:shape-registry", "physics:material-registry", "physics:collider-registry", "physics:spatial-transform-sync", "physics:body-registry", "physics:spatial-partition", "physics:broad-phase"], provides: ["physics:object-shape-sync"],
    responsibility: "Resolve explicit root and part references, verify the provider and content, derive local attachment plans and reuse equivalent shape IDs.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-object.mjs"],
    module: "./src/core-domains/physics/integration/kits/object-shape-sync-kit/index.js", exportName: "createObjectShapeSyncKit",
    publicSubpath: "./domains/physics/integration/object-shape-sync"
  }),
  atomicKit({
    id: "actor-body-sync-kit", domainPath, apiName: "physicsActorBodySync",
    requires: ["n:physics", "actor:identity", "actor:embodiment", "object:registry", "physics:body-registry"], provides: ["physics:actor-body-sync"],
    responsibility: "Map distinct actor, optional object and body IDs. Validate current records, status and generation on every use.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-actor.mjs"],
    module: "./src/core-domains/physics/integration/kits/actor-body-sync-kit/index.js", exportName: "createActorBodySyncKit",
    publicSubpath: "./domains/physics/integration/actor-body-sync"
  }),
  atomicKit({
    id: "motion-intent-sync-kit", domainPath, apiName: "physicsMotionIntentSync",
    requires: ["n:physics", "motion:intent", "physics:body-velocity", "physics:actor-body-sync"], provides: ["physics:motion-intent-sync"],
    responsibility: "Validate explicit IDs, sequence and target binding. Translate object vectors to arrays and sort deterministically.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-motion.mjs"],
    module: "./src/core-domains/physics/integration/kits/motion-intent-sync-kit/index.js", exportName: "createMotionIntentSyncKit",
    publicSubpath: "./domains/physics/integration/motion-intent-sync"
  }),
  atomicKit({
    id: "world-surface-sync-kit", domainPath, apiName: "physicsWorldSurfaceSync",
    requires: ["n:physics", "world:surface", "physics:world-registry", "physics:slope-contact", "physics:terrain-collision", "physics:ground-query"], provides: ["physics:world-surface-sync"],
    responsibility: "Use the explicit world link and frame, map normal and signed distance, select eligible support once.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-world.mjs"],
    module: "./src/core-domains/physics/integration/kits/world-surface-sync-kit/index.js", exportName: "createWorldSurfaceSyncKit",
    publicSubpath: "./domains/physics/integration/world-surface-sync"
  }),
  atomicKit({
    id: "terrain-collider-sync-kit", domainPath, apiName: "physicsTerrainColliderSync",
    requires: ["n:physics", "world:terrain-sampling", "physics:body-registry", "physics:heightfield-shape", "physics:heightfield-collision", "physics:material-registry", "physics:collider-registry", "physics:shape-registry", "physics:broad-phase", "physics:spatial-partition", "physics:world-surface-sync"], provides: ["physics:terrain-collider-sync"],
    responsibility: "Plan content-keyed static shapes, place their origins once, sample the prepared triangles, reconcile owned collider and proxy records.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-integration-terrain.mjs"],
    module: "./src/core-domains/physics/integration/kits/terrain-collider-sync-kit/index.js", exportName: "createTerrainColliderSyncKit",
    publicSubpath: "./domains/physics/integration/terrain-collider-sync"
  }),
  atomicKit({
    id: "physics-output-state-kit", domainPath, apiName: "physicsOutputState",
    requires: ["n:physics", "physics:body-registry", "physics:step", "physics:fixed-step-solver", "physics:contact-persistence"], provides: ["physics:output-state"],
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
