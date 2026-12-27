import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameContext } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-context-kit");

export const createFrameContextKit = defineCalculation(manifest, { evaluate: frameContext });
