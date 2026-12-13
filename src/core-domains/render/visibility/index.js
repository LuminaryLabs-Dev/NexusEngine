import { createRenderVisibilityQueryKit } from "./kits/render-visibility-query-kit/index.js";
import { createFrustumCullingKit } from "./kits/frustum-culling-kit/index.js";
import { createOcclusionCullingKit } from "./kits/occlusion-culling-kit/index.js";
import { createPortalCullingKit } from "./kits/portal-culling-kit/index.js";
import { createDistanceCullingKit } from "./kits/distance-culling-kit/index.js";
import { createLayerCullingKit } from "./kits/layer-culling-kit/index.js";
import { createLodSelectionKit } from "./kits/lod-selection-kit/index.js";
import { createImpostorSelectionKit } from "./kits/impostor-selection-kit/index.js";
import { createVisibilityCacheKit } from "./kits/visibility-cache-kit/index.js";

export {
  createRenderVisibilityQueryKit,
  createFrustumCullingKit,
  createOcclusionCullingKit,
  createPortalCullingKit,
  createDistanceCullingKit,
  createLayerCullingKit,
  createLodSelectionKit,
  createImpostorSelectionKit,
  createVisibilityCacheKit
};
export { RENDER_VISIBILITY_KIT_MANIFESTS, renderVisibilitySubdomainManifest } from "./visibility-manifests.js";

export function createRenderVisibilityDomain(config = {}) {
  return [
    createRenderVisibilityQueryKit(config.renderVisibilityQuery),
    createFrustumCullingKit(config.frustumCulling),
    createOcclusionCullingKit(config.occlusionCulling),
    createPortalCullingKit(config.portalCulling),
    createDistanceCullingKit(config.distanceCulling),
    createLayerCullingKit(config.layerCulling),
    createLodSelectionKit(config.lodSelection),
    createImpostorSelectionKit(config.impostorSelection),
    createVisibilityCacheKit(config.visibilityCache)
  ];
}
export { prepareBoxFrustum } from "./visibility.js";
