import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { animationRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "animation-render-bridge-kit");
export const createAnimationRenderBridgeKit = defineCalculation(manifest, { evaluate: animationRenderBridge });
