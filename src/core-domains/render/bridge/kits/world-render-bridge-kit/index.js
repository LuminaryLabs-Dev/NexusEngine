import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { worldRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "world-render-bridge-kit");
export function createWorldRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: worldRenderBridge }, config);
}
