import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrCompositor, createFrameSubmission } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-compositor-kit");
export const createXrCompositorKit = defineCalculation(manifest, { evaluate: xrCompositor, createFrameSubmission });
