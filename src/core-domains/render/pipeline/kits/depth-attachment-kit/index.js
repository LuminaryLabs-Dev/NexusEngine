import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { depthAttachment } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "depth-attachment-kit");

export function createDepthAttachmentKit(config = {}) {
  return createPureOperationKit(manifest, { compile: depthAttachment }, config);
}
