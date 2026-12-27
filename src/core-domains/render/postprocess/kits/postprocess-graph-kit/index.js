import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { postprocessGraph } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "postprocess-graph-kit");
export const createPostprocessGraphKit = defineCalculation(manifest, { evaluate: postprocessGraph });
