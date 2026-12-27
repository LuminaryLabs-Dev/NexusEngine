import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:postprocess";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_POSTPROCESS_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "postprocess-graph-kit", domainPath, apiName: "renderPostprocessGraph",
    responsibility: "Evaluate postprocess graph for portable image processing.",
    provides: ["n:render:postprocess", "render:postprocess-graph"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/postprocess-graph-kit/index.js", exportName: "createPostprocessGraphKit",
    publicSubpath: "./domains/render/postprocess/postprocess-graph"
  }),
  atomicKit({
    stateless: true, id: "tone-map-kit", domainPath, apiName: "renderToneMap",
    responsibility: "Evaluate tone map for portable image processing.",
    provides: ["render:tone-map"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/tone-map-kit/index.js", exportName: "createToneMapKit",
    publicSubpath: "./domains/render/postprocess/tone-map"
  }),
  atomicKit({
    stateless: true, id: "color-grade-kit", domainPath, apiName: "renderColorGrade",
    responsibility: "Evaluate color grade for portable image processing.",
    provides: ["render:color-grade"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/color-grade-kit/index.js", exportName: "createColorGradeKit",
    publicSubpath: "./domains/render/postprocess/color-grade"
  }),
  atomicKit({
    stateless: true, id: "bloom-kit", domainPath, apiName: "renderBloom",
    responsibility: "Evaluate bloom for portable image processing.",
    provides: ["render:bloom"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/bloom-kit/index.js", exportName: "createBloomKit",
    publicSubpath: "./domains/render/postprocess/bloom"
  }),
  atomicKit({
    stateless: true, id: "ambient-occlusion-kit", domainPath, apiName: "renderAmbientOcclusion",
    responsibility: "Evaluate ambient occlusion for portable image processing.",
    provides: ["render:ambient-occlusion"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/ambient-occlusion-kit/index.js", exportName: "createAmbientOcclusionKit",
    publicSubpath: "./domains/render/postprocess/ambient-occlusion"
  }),
  atomicKit({
    stateless: true, id: "screen-space-reflection-kit", domainPath, apiName: "renderScreenSpaceReflection",
    responsibility: "Evaluate screen space reflection for portable image processing.",
    provides: ["render:screen-space-reflection"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/screen-space-reflection-kit/index.js", exportName: "createScreenSpaceReflectionKit",
    publicSubpath: "./domains/render/postprocess/screen-space-reflection"
  }),
  atomicKit({
    stateless: true, id: "motion-blur-kit", domainPath, apiName: "renderMotionBlur",
    responsibility: "Evaluate motion blur for portable image processing.",
    provides: ["render:motion-blur"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/motion-blur-kit/index.js", exportName: "createMotionBlurKit",
    publicSubpath: "./domains/render/postprocess/motion-blur"
  }),
  atomicKit({
    stateless: true, id: "depth-of-field-kit", domainPath, apiName: "renderDepthOfField",
    responsibility: "Evaluate depth of field for portable image processing.",
    provides: ["render:depth-of-field"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/depth-of-field-kit/index.js", exportName: "createDepthOfFieldKit",
    publicSubpath: "./domains/render/postprocess/depth-of-field"
  }),
  atomicKit({
    stateless: true, id: "temporal-upscale-kit", domainPath, apiName: "renderTemporalUpscale",
    responsibility: "Evaluate temporal upscale for portable image processing.",
    provides: ["render:temporal-upscale"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/temporal-upscale-kit/index.js", exportName: "createTemporalUpscaleKit",
    publicSubpath: "./domains/render/postprocess/temporal-upscale"
  }),
  atomicKit({
    stateless: true, id: "anti-aliasing-kit", domainPath, apiName: "renderAntiAliasing",
    responsibility: "Evaluate anti aliasing for portable image processing.",
    provides: ["render:anti-aliasing"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/anti-aliasing-kit/index.js", exportName: "createAntiAliasingKit",
    publicSubpath: "./domains/render/postprocess/anti-aliasing"
  }),
  atomicKit({
    stateless: true, id: "postprocess-debug-kit", domainPath, apiName: "renderPostprocessDebug",
    responsibility: "Evaluate postprocess debug for portable image processing.",
    provides: ["render:postprocess-debug"], proofReferences,
    module: "./src/core-domains/render/postprocess/kits/postprocess-debug-kit/index.js", exportName: "createPostprocessDebugKit",
    publicSubpath: "./domains/render/postprocess/postprocess-debug"
  }),
]);
export const renderPostprocessSubdomainManifest = domainNode({
  id: "render-postprocess-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Postprocess", responsibility: "Own portable image processing.",
  owns: ["portable image processing"], forbiddenResponsibilities: ["native handles", "authored world state"],
  requires, provides: RENDER_POSTPROCESS_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
