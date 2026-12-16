import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { bootstrapBody, rigidPose, composePose, projectTransforms } from "../../entities.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "spatial-transform-sync-kit");

export function createSpatialTransformSyncKit(config = {}) {
  return createPureOperationKit(manifest, { bootstrapBody, rigidPose, composePose, projectTransforms, toBodyPose:rigidPose, composeColliderPose:composePose, projectTransform:projectTransforms }, config);
}
