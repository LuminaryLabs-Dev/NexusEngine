import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { stencilState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "stencil-state-kit");

export function createStencilStateKit(config = {}) {
  return createPureOperationKit(manifest, { compile: stencilState }, config);
}
