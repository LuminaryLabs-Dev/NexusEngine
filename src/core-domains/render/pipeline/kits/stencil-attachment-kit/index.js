import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { stencilAttachment } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "stencil-attachment-kit");

export function createStencilAttachmentKit(config = {}) {
  return createPureOperationKit(manifest, { compile: stencilAttachment }, config);
}
