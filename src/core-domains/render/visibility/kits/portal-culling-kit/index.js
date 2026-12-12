import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { portalCulling } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "portal-culling-kit");

export function createPortalCullingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: portalCulling }, config);
}
