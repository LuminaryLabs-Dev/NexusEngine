import { createSpatialTransformSyncKit } from "./kits/spatial-transform-sync-kit/index.js";
import { createObjectShapeSyncKit } from "./kits/object-shape-sync-kit/index.js";
import { createActorBodySyncKit } from "./kits/actor-body-sync-kit/index.js";
import { createMotionIntentSyncKit } from "./kits/motion-intent-sync-kit/index.js";
import { createWorldSurfaceSyncKit } from "./kits/world-surface-sync-kit/index.js";
import { createTerrainColliderSyncKit } from "./kits/terrain-collider-sync-kit/index.js";
import { createPhysicsOutputStateKit } from "./kits/physics-output-state-kit/index.js";

export {
  createSpatialTransformSyncKit,
  createObjectShapeSyncKit,
  createActorBodySyncKit,
  createMotionIntentSyncKit,
  createWorldSurfaceSyncKit,
  createTerrainColliderSyncKit,
  createPhysicsOutputStateKit
};
export { PHYSICS_INTEGRATION_KIT_MANIFESTS, physicsIntegrationSubdomainManifest } from "./integration-manifests.js";
export { bootstrapBody, rigidPose, composePose, projectTransforms } from "./entities.js";
export { planObject } from "./entities.js";
export { attachObject, detachObject } from "./attachments.js";
export { bindActors, verifyBindings } from "./entities.js";
export { unbindActor } from "./attachments.js";
export { resolveIntents } from "./entities.js";
export { worldSupport, selectSupport, sampleWorld, planCells } from "./environment.js";
export { terrainPlan, prepareTerrain, activateTerrain, releaseTerrain } from "./environment.js";
export { frameKey, joinFrame } from "./integration-contracts.js";

export function createPhysicsIntegrationDomain(config = {}) {
  return [
    createSpatialTransformSyncKit(config.spatialTransformSync),
    createObjectShapeSyncKit(config.objectShapeSync),
    createActorBodySyncKit(config.actorBodySync),
    createMotionIntentSyncKit(config.motionIntentSync),
    createWorldSurfaceSyncKit(config.worldSurfaceSync),
    createTerrainColliderSyncKit(config.terrainColliderSync),
    createPhysicsOutputStateKit(config.outputState)
  ];
}
