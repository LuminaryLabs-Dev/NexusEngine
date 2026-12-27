import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameRecovery } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-recovery-kit");

export const createFrameRecoveryKit = defineCalculation(manifest, { evaluate: frameRecovery });
