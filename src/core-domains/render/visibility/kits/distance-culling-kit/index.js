import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { distanceCulling } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "distance-culling-kit");

export function createDistanceCullingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: distanceCulling }, config, [
    { id: "render.distanceVisible", method: "evaluate", inputs: { bounds: "object", eye: "vector3", maxDistance: "number" }, output: "visible", type: "boolean" },
  ]);
}
