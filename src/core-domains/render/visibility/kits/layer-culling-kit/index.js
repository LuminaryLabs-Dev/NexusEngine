import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { layerCulling } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "layer-culling-kit");

export function createLayerCullingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: layerCulling }, config, [
    { id: "render.layersOverlap", method: "evaluate", inputs: { first: "integer", second: "integer" }, output: "visible", type: "boolean" },
  ]);
}
