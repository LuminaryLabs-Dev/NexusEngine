import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:pipeline";
const requires = ["n:render", "render:pass-schema"];
const proofReferences = ["tests/core-domains/core-render-execution.mjs"];

export const RENDER_PIPELINE_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "render-pass-kit", domainPath, apiName: "renderPass",
    responsibility: "Normalize a render pass contract.",
    provides: ["n:render:pipeline", "render:render-pass"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/render-pass-kit/index.js",
    exportName: "createRenderPassKit", publicSubpath: "./domains/render/pipeline/render-pass"
  }),
  atomicKit({
    stateless: true, id: "render-graph-kit", domainPath, apiName: "renderGraph",
    responsibility: "Compile ordered passes and attachment bindings.",
    provides: ["render:render-graph"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/render-graph-kit/index.js",
    exportName: "createRenderGraphKit", publicSubpath: "./domains/render/pipeline/render-graph"
  }),
  atomicKit({
    stateless: true, id: "render-graph-validation-kit", domainPath, apiName: "renderGraphValidation",
    responsibility: "Inspect dependencies and resource compatibility.",
    provides: ["render:render-graph-validation"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/render-graph-validation-kit/index.js",
    exportName: "createRenderGraphValidationKit", publicSubpath: "./domains/render/pipeline/render-graph-validation"
  }),
  atomicKit({
    stateless: true, id: "render-attachment-kit", domainPath, apiName: "renderAttachment",
    responsibility: "Validate a typed render attachment.",
    provides: ["render:render-attachment"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/render-attachment-kit/index.js",
    exportName: "createRenderAttachmentKit", publicSubpath: "./domains/render/pipeline/render-attachment"
  }),
  atomicKit({
    stateless: true, id: "color-attachment-kit", domainPath, apiName: "renderColorAttachment",
    responsibility: "Validate a color target.",
    provides: ["render:color-attachment"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/color-attachment-kit/index.js",
    exportName: "createColorAttachmentKit", publicSubpath: "./domains/render/pipeline/color-attachment"
  }),
  atomicKit({
    stateless: true, id: "depth-attachment-kit", domainPath, apiName: "renderDepthAttachment",
    responsibility: "Validate a depth target.",
    provides: ["render:depth-attachment"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/depth-attachment-kit/index.js",
    exportName: "createDepthAttachmentKit", publicSubpath: "./domains/render/pipeline/depth-attachment"
  }),
  atomicKit({
    stateless: true, id: "stencil-attachment-kit", domainPath, apiName: "renderStencilAttachment",
    responsibility: "Validate a stencil target.",
    provides: ["render:stencil-attachment"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/stencil-attachment-kit/index.js",
    exportName: "createStencilAttachmentKit", publicSubpath: "./domains/render/pipeline/stencil-attachment"
  }),
  atomicKit({
    stateless: true, id: "resolve-attachment-kit", domainPath, apiName: "renderResolveAttachment",
    responsibility: "Validate multisample resolve compatibility.",
    provides: ["render:resolve-attachment"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/resolve-attachment-kit/index.js",
    exportName: "createResolveAttachmentKit", publicSubpath: "./domains/render/pipeline/resolve-attachment"
  }),
  atomicKit({
    stateless: true, id: "pipeline-state-kit", domainPath, apiName: "renderPipelineState",
    responsibility: "Assemble pipeline state.",
    provides: ["render:pipeline-state"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/pipeline-state-kit/index.js",
    exportName: "createPipelineStateKit", publicSubpath: "./domains/render/pipeline/pipeline-state"
  }),
  atomicKit({
    stateless: true, id: "depth-state-kit", domainPath, apiName: "renderDepthState",
    responsibility: "Validate depth comparison and write state.",
    provides: ["render:depth-state"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/depth-state-kit/index.js",
    exportName: "createDepthStateKit", publicSubpath: "./domains/render/pipeline/depth-state"
  }),
  atomicKit({
    stateless: true, id: "stencil-state-kit", domainPath, apiName: "renderStencilState",
    responsibility: "Validate stencil operations and reference.",
    provides: ["render:stencil-state"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/stencil-state-kit/index.js",
    exportName: "createStencilStateKit", publicSubpath: "./domains/render/pipeline/stencil-state"
  }),
  atomicKit({
    stateless: true, id: "blend-state-kit", domainPath, apiName: "renderBlendState",
    responsibility: "Normalize color blending policy.",
    provides: ["render:blend-state"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/blend-state-kit/index.js",
    exportName: "createBlendStateKit", publicSubpath: "./domains/render/pipeline/blend-state"
  }),
  atomicKit({
    stateless: true, id: "raster-state-kit", domainPath, apiName: "renderRasterState",
    responsibility: "Validate raster face orientation.",
    provides: ["render:raster-state"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/raster-state-kit/index.js",
    exportName: "createRasterStateKit", publicSubpath: "./domains/render/pipeline/raster-state"
  }),
  atomicKit({
    stateless: true, id: "culling-state-kit", domainPath, apiName: "renderCullingState",
    responsibility: "Select culled faces.",
    provides: ["render:culling-state"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/culling-state-kit/index.js",
    exportName: "createCullingStateKit", publicSubpath: "./domains/render/pipeline/culling-state"
  }),
  atomicKit({
    stateless: true, id: "polygon-offset-kit", domainPath, apiName: "renderPolygonOffset",
    responsibility: "Validate polygon depth bias.",
    provides: ["render:polygon-offset"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/polygon-offset-kit/index.js",
    exportName: "createPolygonOffsetKit", publicSubpath: "./domains/render/pipeline/polygon-offset"
  }),
  atomicKit({
    stateless: true, id: "pipeline-cache-kit", domainPath, apiName: "renderPipelineCache",
    responsibility: "Key and deduplicate immutable pipeline states.",
    provides: ["render:pipeline-cache"], proofReferences,
    module: "./src/core-domains/render/pipeline/kits/pipeline-cache-kit/index.js",
    exportName: "createPipelineCacheKit", publicSubpath: "./domains/render/pipeline/pipeline-cache"
  }),
]);

export const renderPipelineSubdomainManifest = domainNode({
  id: "render-pipeline-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Pipeline", responsibility: "Validate rendering state and order attachment execution.",
  owns: ["Validate rendering state and order attachment execution"], forbiddenResponsibilities: ["concrete backend allocation"],
  requires, provides: RENDER_PIPELINE_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
