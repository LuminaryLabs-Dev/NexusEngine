import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_ANIMATION_KIT_MANIFESTS } from "../../animation-manifests.js";
import { poseUpload } from "../../animation.js";

const manifest = RENDER_ANIMATION_KIT_MANIFESTS.find(entry => entry.id === "pose-upload-kit");

export function createPoseUploadKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: poseUpload }, config);
}
