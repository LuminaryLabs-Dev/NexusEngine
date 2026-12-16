import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { motionBlur } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "motion-blur-kit");
export function createMotionBlurKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: motionBlur }, config);
}
