import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrCompositor } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-compositor-kit");
export function createXrCompositorKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: xrCompositor }, config);
}
