import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { antiAliasing } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "anti-aliasing-kit");
export function createAntiAliasingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: antiAliasing }, config);
}
