import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { polygonOffset } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "polygon-offset-kit");

export const createPolygonOffsetKit = defineCalculation(manifest, { compile: polygonOffset });
