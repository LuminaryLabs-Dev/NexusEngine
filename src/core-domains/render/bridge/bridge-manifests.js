import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:bridge";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_BRIDGE_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "presentation-render-bridge-kit", domainPath, apiName: "renderPresentationRenderBridge",
    responsibility: "Evaluate presentation render bridge for published world and view projections.",
    provides: ["n:render:bridge", "render:presentation-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/presentation-render-bridge-kit/index.js", exportName: "createPresentationRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/presentation-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "object-render-bridge-kit", domainPath, apiName: "renderObjectRenderBridge",
    responsibility: "Evaluate object render bridge for published world and view projections.",
    provides: ["render:object-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/object-render-bridge-kit/index.js", exportName: "createObjectRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/object-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "world-render-bridge-kit", domainPath, apiName: "renderWorldRenderBridge",
    responsibility: "Evaluate world render bridge for published world and view projections.",
    provides: ["render:world-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/world-render-bridge-kit/index.js", exportName: "createWorldRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/world-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "asset-render-bridge-kit", domainPath, apiName: "renderAssetRenderBridge",
    responsibility: "Evaluate asset render bridge for published world and view projections.",
    provides: ["render:asset-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/asset-render-bridge-kit/index.js", exportName: "createAssetRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/asset-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "camera-render-bridge-kit", domainPath, apiName: "renderCameraRenderBridge",
    responsibility: "Evaluate camera render bridge for published world and view projections.",
    provides: ["render:camera-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/camera-render-bridge-kit/index.js", exportName: "createCameraRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/camera-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "animation-render-bridge-kit", domainPath, apiName: "renderAnimationRenderBridge",
    responsibility: "Evaluate animation render bridge for published world and view projections.",
    provides: ["render:animation-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/animation-render-bridge-kit/index.js", exportName: "createAnimationRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/animation-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "lighting-render-bridge-kit", domainPath, apiName: "renderLightingRenderBridge",
    responsibility: "Evaluate lighting render bridge for published world and view projections.",
    provides: ["render:lighting-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/lighting-render-bridge-kit/index.js", exportName: "createLightingRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/lighting-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "sky-render-bridge-kit", domainPath, apiName: "renderSkyRenderBridge",
    responsibility: "Evaluate sky render bridge for published world and view projections.",
    provides: ["render:sky-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/sky-render-bridge-kit/index.js", exportName: "createSkyRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/sky-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "terrain-render-bridge-kit", domainPath, apiName: "renderTerrainRenderBridge",
    responsibility: "Evaluate terrain render bridge for published world and view projections.",
    provides: ["render:terrain-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/terrain-render-bridge-kit/index.js", exportName: "createTerrainRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/terrain-render-bridge"
  }),
  atomicKit({
    stateless: true, id: "water-render-bridge-kit", domainPath, apiName: "renderWaterRenderBridge",
    responsibility: "Evaluate water render bridge for published world and view projections.",
    provides: ["render:water-render-bridge"], proofReferences,
    module: "./src/core-domains/render/bridge/kits/water-render-bridge-kit/index.js", exportName: "createWaterRenderBridgeKit",
    publicSubpath: "./domains/render/bridge/water-render-bridge"
  }),
]);
export const renderBridgeSubdomainManifest = domainNode({
  id: "render-bridge-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Bridge", responsibility: "Own published world and view projections.",
  owns: ["published world and view projections"], forbiddenResponsibilities: ["native handles", "authored world state"],
  requires, provides: RENDER_BRIDGE_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
