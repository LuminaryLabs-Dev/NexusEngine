import { createAnimationRenderStateKit } from "./kits/animation-render-state-kit/index.js";
import { createPoseUploadKit } from "./kits/pose-upload-kit/index.js";
import { createSkinningRenderKit } from "./kits/skinning-render-kit/index.js";
import { createSkeletalBufferKit } from "./kits/skeletal-buffer-kit/index.js";
import { createMorphRenderKit } from "./kits/morph-render-kit/index.js";
import { createBlendRenderKit } from "./kits/blend-render-kit/index.js";
import { createGpuAnimationKit } from "./kits/gpu-animation-kit/index.js";
import { createAnimationCullingKit } from "./kits/animation-culling-kit/index.js";

export {
  createAnimationRenderStateKit,
  createPoseUploadKit,
  createSkinningRenderKit,
  createSkeletalBufferKit,
  createMorphRenderKit,
  createBlendRenderKit,
  createGpuAnimationKit,
  createAnimationCullingKit
};
export { RENDER_ANIMATION_KIT_MANIFESTS, renderAnimationSubdomainManifest } from "./animation-manifests.js";

export function createRenderAnimationDomain(config = {}) {
  return [
    createAnimationRenderStateKit(config.animationRenderState),
    createPoseUploadKit(config.poseUpload),
    createSkinningRenderKit(config.skinningRender),
    createSkeletalBufferKit(config.skeletalBuffer),
    createMorphRenderKit(config.morphRender),
    createBlendRenderKit(config.blendRender),
    createGpuAnimationKit(config.gpuAnimation),
    createAnimationCullingKit(config.animationCulling)
  ];
}
