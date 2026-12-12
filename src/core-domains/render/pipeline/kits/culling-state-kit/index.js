import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { cullingState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "culling-state-kit");

export function createCullingStateKit(config = {}) {
  return createPureOperationKit(manifest, { compile: cullingState }, config);
}
