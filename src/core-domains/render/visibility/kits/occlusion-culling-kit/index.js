import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { occlusionCulling } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "occlusion-culling-kit");

export function createOcclusionCullingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: occlusionCulling }, config);
}
