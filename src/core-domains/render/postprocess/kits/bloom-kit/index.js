import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { bloom } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "bloom-kit");
export function createBloomKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: bloom }, config);
}
