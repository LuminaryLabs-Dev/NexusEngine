import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { cameraRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "camera-render-bridge-kit");
export function createCameraRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: cameraRenderBridge }, config);
}
