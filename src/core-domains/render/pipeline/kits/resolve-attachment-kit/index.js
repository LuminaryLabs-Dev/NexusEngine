import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { resolveAttachment } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "resolve-attachment-kit");

export function createResolveAttachmentKit(config = {}) {
  return createPureOperationKit(manifest, { compile: resolveAttachment }, config);
}
