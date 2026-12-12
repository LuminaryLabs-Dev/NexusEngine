import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { renderGraph } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "render-graph-kit");

export function createRenderGraphKit(config = {}) {
  return createPureOperationKit(manifest, { compile: renderGraph }, config);
}
