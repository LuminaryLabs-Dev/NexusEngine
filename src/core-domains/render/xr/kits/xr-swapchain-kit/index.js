import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrSwapchain } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-swapchain-kit");
export function createXrSwapchainKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: xrSwapchain }, config);
}
