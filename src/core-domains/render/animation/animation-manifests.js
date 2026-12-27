import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:animation";
const requires = ["n:render", "render:skinning-buffer","render:morph-target"];
const proofReferences = ["tests/core-domains/core-render-motion.mjs"];

export const RENDER_ANIMATION_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "animation-render-state-kit", domainPath, apiName: "renderAnimationRenderState",
    responsibility: "Evaluate visible poses at the current sample time.",
    provides: ["n:render:animation", "render:animation-render-state"], proofReferences,
    module: "./src/core-domains/render/animation/kits/animation-render-state-kit/index.js",
    exportName: "createAnimationRenderStateKit", publicSubpath: "./domains/render/animation/animation-render-state"
  }),
  atomicKit({
    stateless: true, id: "pose-upload-kit", domainPath, apiName: "renderPoseUpload",
    responsibility: "Encode affine pose matrices for upload.",
    provides: ["render:pose-upload"], proofReferences,
    module: "./src/core-domains/render/animation/kits/pose-upload-kit/index.js",
    exportName: "createPoseUploadKit", publicSubpath: "./domains/render/animation/pose-upload"
  }),
  atomicKit({
    stateless: true, id: "skinning-render-kit", domainPath, apiName: "renderSkinningRender",
    responsibility: "Apply weighted affine skinning.",
    provides: ["render:skinning-render"], proofReferences,
    module: "./src/core-domains/render/animation/kits/skinning-render-kit/index.js",
    exportName: "createSkinningRenderKit", publicSubpath: "./domains/render/animation/skinning-render"
  }),
  atomicKit({
    stateless: true, id: "skeletal-buffer-kit", domainPath, apiName: "renderSkeletalBuffer",
    responsibility: "Build joint palettes from world and inverse bind transforms.",
    provides: ["render:skeletal-buffer"], proofReferences,
    module: "./src/core-domains/render/animation/kits/skeletal-buffer-kit/index.js",
    exportName: "createSkeletalBufferKit", publicSubpath: "./domains/render/animation/skeletal-buffer"
  }),
  atomicKit({
    stateless: true, id: "morph-render-kit", domainPath, apiName: "renderMorphRender",
    responsibility: "Apply a stack of morph targets.",
    provides: ["render:morph-render"], proofReferences,
    module: "./src/core-domains/render/animation/kits/morph-render-kit/index.js",
    exportName: "createMorphRenderKit", publicSubpath: "./domains/render/animation/morph-render"
  }),
  atomicKit({
    stateless: true, id: "blend-render-kit", domainPath, apiName: "renderBlendRender",
    responsibility: "Blend corresponding vertex positions.",
    provides: ["render:blend-render"], proofReferences,
    module: "./src/core-domains/render/animation/kits/blend-render-kit/index.js",
    exportName: "createBlendRenderKit", publicSubpath: "./domains/render/animation/blend-render"
  }),
  atomicKit({
    stateless: true, id: "gpu-animation-kit", domainPath, apiName: "renderGpuAnimation",
    responsibility: "Prepare normalized GPU joint and weight attributes.",
    provides: ["render:gpu-animation"], proofReferences,
    module: "./src/core-domains/render/animation/kits/gpu-animation-kit/index.js",
    exportName: "createGpuAnimationKit", publicSubpath: "./domains/render/animation/gpu-animation"
  }),
  atomicKit({
    stateless: true, id: "animation-culling-kit", domainPath, apiName: "renderAnimationCulling",
    responsibility: "Decide animation work from view visibility.",
    provides: ["render:animation-culling"], proofReferences,
    module: "./src/core-domains/render/animation/kits/animation-culling-kit/index.js",
    exportName: "createAnimationCullingKit", publicSubpath: "./domains/render/animation/animation-culling"
  }),
]);

export const renderAnimationSubdomainManifest = domainNode({
  id: "render-animation-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Animation", responsibility: "Skin and deform indexed geometry.",
  owns: ["Skin and deform indexed geometry"], forbiddenResponsibilities: ["animation timelines or native handles"],
  requires, provides: RENDER_ANIMATION_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
