import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:visibility";
// Visibility methods consume caller-supplied records without reading live scene or camera services.
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-motion.mjs"];

export const RENDER_VISIBILITY_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "render-visibility-query-kit", domainPath, apiName: "renderVisibilityQuery", requires,
    responsibility: "Union visible views for a bounded scene instance.",
    provides: ["n:render:visibility", "render:render-visibility-query"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/render-visibility-query-kit/index.js",
    exportName: "createRenderVisibilityQueryKit", publicSubpath: "./domains/render/visibility/render-visibility-query"
  }),
  atomicKit({
    id: "frustum-culling-kit", domainPath, apiName: "renderFrustumCulling", requires,
    responsibility: "Test spheres and batches of axis-aligned boxes against clip planes.",
    provides: ["render:frustum-culling"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/frustum-culling-kit/index.js",
    exportName: "createFrustumCullingKit", publicSubpath: "./domains/render/visibility/frustum-culling"
  }),
  atomicKit({
    id: "occlusion-culling-kit", domainPath, apiName: "renderOcclusionCulling", requires,
    responsibility: "Apply per-view occlusion evidence.",
    provides: ["render:occlusion-culling"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/occlusion-culling-kit/index.js",
    exportName: "createOcclusionCullingKit", publicSubpath: "./domains/render/visibility/occlusion-culling"
  }),
  atomicKit({
    id: "portal-culling-kit", domainPath, apiName: "renderPortalCulling", requires,
    responsibility: "Traverse open directed portals.",
    provides: ["render:portal-culling"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/portal-culling-kit/index.js",
    exportName: "createPortalCullingKit", publicSubpath: "./domains/render/visibility/portal-culling"
  }),
  atomicKit({
    id: "distance-culling-kit", domainPath, apiName: "renderDistanceCulling", requires,
    responsibility: "Test distance to the nearest extent.",
    provides: ["render:distance-culling"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/distance-culling-kit/index.js",
    exportName: "createDistanceCullingKit", publicSubpath: "./domains/render/visibility/distance-culling"
  }),
  atomicKit({
    id: "layer-culling-kit", domainPath, apiName: "renderLayerCulling", requires,
    responsibility: "Intersect layer masks.",
    provides: ["render:layer-culling"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/layer-culling-kit/index.js",
    exportName: "createLayerCullingKit", publicSubpath: "./domains/render/visibility/layer-culling"
  }),
  atomicKit({
    id: "lod-selection-kit", domainPath, apiName: "renderLodSelection", requires,
    responsibility: "Select distance detail tier.",
    provides: ["render:lod-selection"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/lod-selection-kit/index.js",
    exportName: "createLodSelectionKit", publicSubpath: "./domains/render/visibility/lod-selection"
  }),
  atomicKit({
    id: "impostor-selection-kit", domainPath, apiName: "renderImpostorSelection", requires,
    responsibility: "Choose a far-distance impostor.",
    provides: ["render:impostor-selection"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/impostor-selection-kit/index.js",
    exportName: "createImpostorSelectionKit", publicSubpath: "./domains/render/visibility/impostor-selection"
  }),
  atomicKit({
    id: "visibility-cache-kit", domainPath, apiName: "renderVisibilityCache", requires,
    responsibility: "Key visibility results by scene and view state.",
    provides: ["render:visibility-cache"], proofReferences,
    module: "./src/core-domains/render/visibility/kits/visibility-cache-kit/index.js",
    exportName: "createVisibilityCacheKit", publicSubpath: "./domains/render/visibility/visibility-cache"
  }),
]);

export const renderVisibilitySubdomainManifest = domainNode({
  id: "render-visibility-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Visibility", responsibility: "Determine multi-view visibility and detail.",
  owns: ["Determine multi-view visibility and detail"], forbiddenResponsibilities: ["physics line of sight or world state"],
  requires, provides: RENDER_VISIBILITY_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
