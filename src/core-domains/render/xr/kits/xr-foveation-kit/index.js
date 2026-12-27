import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrFoveation } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-foveation-kit");
export const createXrFoveationKit = defineCalculation(manifest, { evaluate: xrFoveation });
