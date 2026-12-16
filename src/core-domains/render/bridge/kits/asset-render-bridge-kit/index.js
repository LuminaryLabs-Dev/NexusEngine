import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { assetRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "asset-render-bridge-kit");
export function createAssetRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: assetRenderBridge }, config);
}
