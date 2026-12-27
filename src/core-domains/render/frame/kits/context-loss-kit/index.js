import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { contextLoss } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "context-loss-kit");

export const createContextLossKit = defineCalculation(manifest, { evaluate: contextLoss });
