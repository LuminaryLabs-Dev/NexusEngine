import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { presentationRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "presentation-render-bridge-kit");
export function createPresentationRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: presentationRenderBridge }, config);
}
