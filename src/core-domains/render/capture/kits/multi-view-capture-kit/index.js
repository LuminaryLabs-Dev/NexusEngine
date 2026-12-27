import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { multiViewCapture } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "multi-view-capture-kit");
export const createMultiViewCaptureKit = defineCalculation(manifest, { evaluate: multiViewCapture });
