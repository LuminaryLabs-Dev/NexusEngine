import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { cameraRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "camera-render-bridge-kit");
export const createCameraRenderBridgeKit = defineCalculation(manifest, { evaluate: cameraRenderBridge });
