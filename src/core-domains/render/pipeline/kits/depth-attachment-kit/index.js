import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { depthAttachment } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "depth-attachment-kit");

export const createDepthAttachmentKit = defineCalculation(manifest, { compile: depthAttachment });
