import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrRenderDevice } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-render-device-kit");
export function createXrRenderDeviceKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: xrRenderDevice }, config);
}
