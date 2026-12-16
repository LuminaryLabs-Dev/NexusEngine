export * from "./operations.js";
export * from "./bridge-manifests.js";
import { createPresentationRenderBridgeKit } from "./kits/presentation-render-bridge-kit/index.js";
export { createPresentationRenderBridgeKit };
import { createObjectRenderBridgeKit } from "./kits/object-render-bridge-kit/index.js";
export { createObjectRenderBridgeKit };
import { createWorldRenderBridgeKit } from "./kits/world-render-bridge-kit/index.js";
export { createWorldRenderBridgeKit };
import { createAssetRenderBridgeKit } from "./kits/asset-render-bridge-kit/index.js";
export { createAssetRenderBridgeKit };
import { createCameraRenderBridgeKit } from "./kits/camera-render-bridge-kit/index.js";
export { createCameraRenderBridgeKit };
import { createAnimationRenderBridgeKit } from "./kits/animation-render-bridge-kit/index.js";
export { createAnimationRenderBridgeKit };
import { createLightingRenderBridgeKit } from "./kits/lighting-render-bridge-kit/index.js";
export { createLightingRenderBridgeKit };
import { createSkyRenderBridgeKit } from "./kits/sky-render-bridge-kit/index.js";
export { createSkyRenderBridgeKit };
import { createTerrainRenderBridgeKit } from "./kits/terrain-render-bridge-kit/index.js";
export { createTerrainRenderBridgeKit };
import { createWaterRenderBridgeKit } from "./kits/water-render-bridge-kit/index.js";
export { createWaterRenderBridgeKit };

export function createRenderBridgeDomain(config = {}) {
  return [
    createPresentationRenderBridgeKit(config.presentationRenderBridge),
    createObjectRenderBridgeKit(config.objectRenderBridge),
    createWorldRenderBridgeKit(config.worldRenderBridge),
    createAssetRenderBridgeKit(config.assetRenderBridge),
    createCameraRenderBridgeKit(config.cameraRenderBridge),
    createAnimationRenderBridgeKit(config.animationRenderBridge),
    createLightingRenderBridgeKit(config.lightingRenderBridge),
    createSkyRenderBridgeKit(config.skyRenderBridge),
    createTerrainRenderBridgeKit(config.terrainRenderBridge),
    createWaterRenderBridgeKit(config.waterRenderBridge)
  ];
}
