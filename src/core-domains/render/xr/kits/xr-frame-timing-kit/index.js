import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrFrameTiming } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-frame-timing-kit");
export const createXrFrameTimingKit = defineCalculation(manifest, { evaluate: xrFrameTiming });
