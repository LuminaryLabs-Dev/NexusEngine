import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrView } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-view-kit");
export function createXrViewKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: xrView }, config);
}
