import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { objectRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "object-render-bridge-kit");
export function createObjectRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: objectRenderBridge }, config);
}
