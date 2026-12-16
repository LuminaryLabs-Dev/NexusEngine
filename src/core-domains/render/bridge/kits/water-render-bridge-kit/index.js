import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { waterRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "water-render-bridge-kit");
export function createWaterRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: waterRenderBridge }, config);
}
