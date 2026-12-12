import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { pipelineState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "pipeline-state-kit");

export function createPipelineStateKit(config = {}) {
  return createPureOperationKit(manifest, { compile: pipelineState }, config);
}
