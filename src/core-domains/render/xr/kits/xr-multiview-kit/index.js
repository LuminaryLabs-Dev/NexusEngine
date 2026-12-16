import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrMultiview } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-multiview-kit");
export function createXrMultiviewKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: xrMultiview }, config);
}
