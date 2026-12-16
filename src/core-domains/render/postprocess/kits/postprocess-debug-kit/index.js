import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { postprocessDebug } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "postprocess-debug-kit");
export function createPostprocessDebugKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: postprocessDebug }, config);
}
