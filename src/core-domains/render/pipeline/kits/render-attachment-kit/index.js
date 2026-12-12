import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { renderAttachment } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "render-attachment-kit");

export function createRenderAttachmentKit(config = {}) {
  return createPureOperationKit(manifest, { compile: renderAttachment }, config);
}
