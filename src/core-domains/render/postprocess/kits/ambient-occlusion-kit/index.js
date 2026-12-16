import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { ambientOcclusion } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "ambient-occlusion-kit");
export function createAmbientOcclusionKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: ambientOcclusion }, config);
}
