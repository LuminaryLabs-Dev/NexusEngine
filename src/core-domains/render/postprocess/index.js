export * from "./operations.js";
export * from "./postprocess-manifests.js";
import { createPostprocessGraphKit } from "./kits/postprocess-graph-kit/index.js";
export { createPostprocessGraphKit };
import { createToneMapKit } from "./kits/tone-map-kit/index.js";
export { createToneMapKit };
import { createColorGradeKit } from "./kits/color-grade-kit/index.js";
export { createColorGradeKit };
import { createBloomKit } from "./kits/bloom-kit/index.js";
export { createBloomKit };
import { createAmbientOcclusionKit } from "./kits/ambient-occlusion-kit/index.js";
export { createAmbientOcclusionKit };
import { createScreenSpaceReflectionKit } from "./kits/screen-space-reflection-kit/index.js";
export { createScreenSpaceReflectionKit };
import { createMotionBlurKit } from "./kits/motion-blur-kit/index.js";
export { createMotionBlurKit };
import { createDepthOfFieldKit } from "./kits/depth-of-field-kit/index.js";
export { createDepthOfFieldKit };
import { createTemporalUpscaleKit } from "./kits/temporal-upscale-kit/index.js";
export { createTemporalUpscaleKit };
import { createAntiAliasingKit } from "./kits/anti-aliasing-kit/index.js";
export { createAntiAliasingKit };
import { createPostprocessDebugKit } from "./kits/postprocess-debug-kit/index.js";
export { createPostprocessDebugKit };

export function createRenderPostprocessDomain(config = {}) {
  return [
    createPostprocessGraphKit(config.postprocessGraph),
    createToneMapKit(config.toneMap),
    createColorGradeKit(config.colorGrade),
    createBloomKit(config.bloom),
    createAmbientOcclusionKit(config.ambientOcclusion),
    createScreenSpaceReflectionKit(config.screenSpaceReflection),
    createMotionBlurKit(config.motionBlur),
    createDepthOfFieldKit(config.depthOfField),
    createTemporalUpscaleKit(config.temporalUpscale),
    createAntiAliasingKit(config.antiAliasing),
    createPostprocessDebugKit(config.postprocessDebug)
  ];
}
