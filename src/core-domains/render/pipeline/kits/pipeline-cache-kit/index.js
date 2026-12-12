import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { pipelineCache } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "pipeline-cache-kit");

export function createPipelineCacheKit(config = {}) {
  return createPureOperationKit(manifest, { compile: pipelineCache }, config);
}
