export { executeRenderGraph } from "./execution.js";
import { createRenderPassKit } from "./kits/render-pass-kit/index.js";
import { createRenderGraphKit } from "./kits/render-graph-kit/index.js";
import { createRenderGraphValidationKit } from "./kits/render-graph-validation-kit/index.js";
import { createRenderAttachmentKit } from "./kits/render-attachment-kit/index.js";
import { createColorAttachmentKit } from "./kits/color-attachment-kit/index.js";
import { createDepthAttachmentKit } from "./kits/depth-attachment-kit/index.js";
import { createStencilAttachmentKit } from "./kits/stencil-attachment-kit/index.js";
import { createResolveAttachmentKit } from "./kits/resolve-attachment-kit/index.js";
import { createPipelineStateKit } from "./kits/pipeline-state-kit/index.js";
import { createDepthStateKit } from "./kits/depth-state-kit/index.js";
import { createStencilStateKit } from "./kits/stencil-state-kit/index.js";
import { createBlendStateKit } from "./kits/blend-state-kit/index.js";
import { createRasterStateKit } from "./kits/raster-state-kit/index.js";
import { createCullingStateKit } from "./kits/culling-state-kit/index.js";
import { createPolygonOffsetKit } from "./kits/polygon-offset-kit/index.js";
import { createPipelineCacheKit } from "./kits/pipeline-cache-kit/index.js";

export {
  createRenderPassKit,
  createRenderGraphKit,
  createRenderGraphValidationKit,
  createRenderAttachmentKit,
  createColorAttachmentKit,
  createDepthAttachmentKit,
  createStencilAttachmentKit,
  createResolveAttachmentKit,
  createPipelineStateKit,
  createDepthStateKit,
  createStencilStateKit,
  createBlendStateKit,
  createRasterStateKit,
  createCullingStateKit,
  createPolygonOffsetKit,
  createPipelineCacheKit
};
export { RENDER_PIPELINE_KIT_MANIFESTS, renderPipelineSubdomainManifest } from "./pipeline-manifests.js";

export function createRenderPipelineDomain(config = {}) {
  return [
    createRenderPassKit(config.renderPass),
    createRenderGraphKit(config.renderGraph),
    createRenderGraphValidationKit(config.renderGraphValidation),
    createRenderAttachmentKit(config.renderAttachment),
    createColorAttachmentKit(config.colorAttachment),
    createDepthAttachmentKit(config.depthAttachment),
    createStencilAttachmentKit(config.stencilAttachment),
    createResolveAttachmentKit(config.resolveAttachment),
    createPipelineStateKit(config.pipelineState),
    createDepthStateKit(config.depthState),
    createStencilStateKit(config.stencilState),
    createBlendStateKit(config.blendState),
    createRasterStateKit(config.rasterState),
    createCullingStateKit(config.cullingState),
    createPolygonOffsetKit(config.polygonOffset),
    createPipelineCacheKit(config.pipelineCache)
  ];
}
