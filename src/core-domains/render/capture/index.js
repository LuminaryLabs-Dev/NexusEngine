export * from "./operations.js";
export * from "./capture-manifests.js";
import { createRenderCaptureKit } from "./kits/render-capture-kit/index.js";
export { createRenderCaptureKit };
import { createScreenshotKit } from "./kits/screenshot-kit/index.js";
export { createScreenshotKit };
import { createVideoFrameKit } from "./kits/video-frame-kit/index.js";
export { createVideoFrameKit };
import { createMultiViewCaptureKit } from "./kits/multi-view-capture-kit/index.js";
export { createMultiViewCaptureKit };
import { createRenderReadbackKit } from "./kits/render-readback-kit/index.js";
export { createRenderReadbackKit };
import { createCaptureIntegrityKit } from "./kits/capture-integrity-kit/index.js";
export { createCaptureIntegrityKit };

export function createRenderCaptureDomain(config = {}) {
  return [
    createRenderCaptureKit(config.renderCapture),
    createScreenshotKit(config.screenshot),
    createVideoFrameKit(config.videoFrame),
    createMultiViewCaptureKit(config.multiViewCapture),
    createRenderReadbackKit(config.renderReadback),
    createCaptureIntegrityKit(config.captureIntegrity)
  ];
}
