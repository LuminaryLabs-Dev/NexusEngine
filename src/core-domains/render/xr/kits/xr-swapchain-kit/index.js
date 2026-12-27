import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrSwapchain } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-swapchain-kit");
export const createXrSwapchainKit = defineCalculation(manifest, { evaluate: xrSwapchain });
