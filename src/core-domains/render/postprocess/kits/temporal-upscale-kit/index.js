import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { temporalUpscale } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "temporal-upscale-kit");
export function createTemporalUpscaleKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: temporalUpscale }, config);
}
