import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { createRenderPassContract } from "../../contract.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "render-pass-kit");

export const createRenderPassKit = defineCalculation(manifest, { compile: createRenderPassContract });
