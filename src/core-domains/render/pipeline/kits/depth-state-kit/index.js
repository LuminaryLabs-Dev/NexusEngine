import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { depthState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "depth-state-kit");

export function createDepthStateKit(config = {}) {
  return createPureOperationKit(manifest, { compile: depthState }, config);
}
