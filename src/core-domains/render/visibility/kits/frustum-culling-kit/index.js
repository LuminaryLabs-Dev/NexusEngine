import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { frustumCulling, prepareBoxFrustum } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "frustum-culling-kit");

export function createFrustumCullingKit(config = {}) {
  return createPureOperationKit(manifest, {
    evaluate: frustumCulling,
    evaluateBoxes(boxes, matrix, options) {
      return boxes.map(prepareBoxFrustum(matrix, options));
    }
  }, config);
}
