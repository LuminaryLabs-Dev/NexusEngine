import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderFrameProof } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-frame-proof-kit");
export const createRenderFrameProofKit = defineCalculation(manifest, { evaluate: renderFrameProof });
