import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { screenSpaceReflection } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "screen-space-reflection-kit");
export const createScreenSpaceReflectionKit = defineCalculation(manifest, { evaluate: screenSpaceReflection });
