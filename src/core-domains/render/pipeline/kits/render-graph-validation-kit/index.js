import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { renderGraphValidation } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "render-graph-validation-kit");

export function createRenderGraphValidationKit(config = {}) {
  return createPureOperationKit(manifest, { compile: renderGraphValidation }, config);
}
