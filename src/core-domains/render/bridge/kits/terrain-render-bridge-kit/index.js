import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_BRIDGE_KIT_MANIFESTS } from "../../bridge-manifests.js";
import { terrainRenderBridge } from "../../operations.js";

const manifest = RENDER_BRIDGE_KIT_MANIFESTS.find(entry => entry.id === "terrain-render-bridge-kit");
export function createTerrainRenderBridgeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: terrainRenderBridge }, config);
}
