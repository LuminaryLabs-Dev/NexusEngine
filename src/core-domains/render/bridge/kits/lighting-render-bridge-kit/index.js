import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { lightingRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "lighting-render-bridge-kit");
export function createLightingRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: lightingRenderBridge }, config);
}
