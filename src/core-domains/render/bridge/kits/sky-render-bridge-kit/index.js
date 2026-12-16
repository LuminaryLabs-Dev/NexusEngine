import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { skyRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "sky-render-bridge-kit");
export function createSkyRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: skyRenderBridge }, config);
}
