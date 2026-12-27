import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { postprocessDebug } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "postprocess-debug-kit");
export const createPostprocessDebugKit = defineCalculation(manifest, { evaluate: postprocessDebug });
