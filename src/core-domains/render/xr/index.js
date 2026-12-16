export * from "./operations.js";
export * from "./xr-manifests.js";
import { createXrRenderDeviceKit } from "./kits/xr-render-device-kit/index.js";
export { createXrRenderDeviceKit };
import { createXrViewKit } from "./kits/xr-view-kit/index.js";
export { createXrViewKit };
import { createXrSwapchainKit } from "./kits/xr-swapchain-kit/index.js";
export { createXrSwapchainKit };
import { createXrFrameTimingKit } from "./kits/xr-frame-timing-kit/index.js";
export { createXrFrameTimingKit };
import { createXrCompositorKit } from "./kits/xr-compositor-kit/index.js";
export { createXrCompositorKit };
import { createXrFoveationKit } from "./kits/xr-foveation-kit/index.js";
export { createXrFoveationKit };
import { createXrMultiviewKit } from "./kits/xr-multiview-kit/index.js";
export { createXrMultiviewKit };

export function createRenderXrDomain(config = {}) {
  return [
    createXrRenderDeviceKit(config.xrRenderDevice),
    createXrViewKit(config.xrView),
    createXrSwapchainKit(config.xrSwapchain),
    createXrFrameTimingKit(config.xrFrameTiming),
    createXrCompositorKit(config.xrCompositor),
    createXrFoveationKit(config.xrFoveation),
    createXrMultiviewKit(config.xrMultiview)
  ];
}
