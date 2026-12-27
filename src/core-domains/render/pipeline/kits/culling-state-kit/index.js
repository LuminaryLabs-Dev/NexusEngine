import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { cullingState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "culling-state-kit");

export const createCullingStateKit = defineCalculation(manifest, { compile: cullingState });
