import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { captureIntegrity } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "capture-integrity-kit");
export const createCaptureIntegrityKit = defineCalculation(manifest, { evaluate: captureIntegrity });
