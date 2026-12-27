import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { rasterState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "raster-state-kit");

export const createRasterStateKit = defineCalculation(manifest, { compile: rasterState });
