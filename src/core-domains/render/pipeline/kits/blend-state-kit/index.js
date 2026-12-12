import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { blendState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "blend-state-kit");

export function createBlendStateKit(config = {}) {
  return createPureOperationKit(manifest, { compile: blendState }, config);
}
