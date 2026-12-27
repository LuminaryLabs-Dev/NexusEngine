import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameLifecycle } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-lifecycle-kit");

export const createFrameLifecycleKit = defineCalculation(manifest, { evaluate: frameLifecycle });
