import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { colorAttachment } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "color-attachment-kit");

export function createColorAttachmentKit(config = {}) {
  return createPureOperationKit(manifest, { compile: colorAttachment }, config);
}
