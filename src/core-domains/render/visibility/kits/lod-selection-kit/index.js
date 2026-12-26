import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { lodSelection } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "lod-selection-kit");

export function createLodSelectionKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: lodSelection }, config, [
    { id: "render.lod", method: "evaluate", inputs: { range: "number", thresholds: "array" }, output: "level", type: "integer" },
  ]);
}
