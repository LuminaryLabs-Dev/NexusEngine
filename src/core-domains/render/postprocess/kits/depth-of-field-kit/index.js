import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { depthOfField } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "depth-of-field-kit");
export const createDepthOfFieldKit = defineCalculation(manifest, { evaluate: depthOfField });
