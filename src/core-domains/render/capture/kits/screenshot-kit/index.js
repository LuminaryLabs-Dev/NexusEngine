import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { screenshot } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "screenshot-kit");
export const createScreenshotKit = defineCalculation(manifest, { evaluate: screenshot });
