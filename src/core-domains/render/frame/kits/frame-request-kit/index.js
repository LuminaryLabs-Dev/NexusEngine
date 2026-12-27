import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameRequest } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-request-kit");

export const createFrameRequestKit = defineCalculation(manifest, { evaluate: frameRequest });
