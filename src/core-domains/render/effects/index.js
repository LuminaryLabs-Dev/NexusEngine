export { effectGraph, particleShapes } from "./effects.js";
import { createParticleRenderKit } from "./kits/particle-render-kit/index.js";
import { createTrailRenderKit } from "./kits/trail-render-kit/index.js";
import { createDecalRenderKit } from "./kits/decal-render-kit/index.js";
import { createBillboardRenderKit } from "./kits/billboard-render-kit/index.js";
import { createFoliageRenderKit } from "./kits/foliage-render-kit/index.js";
import { createVolumetricRenderKit } from "./kits/volumetric-render-kit/index.js";
import { createFogRenderKit } from "./kits/fog-render-kit/index.js";
import { createCloudRenderKit } from "./kits/cloud-render-kit/index.js";
import { createWaterRenderKit } from "./kits/water-render-kit/index.js";
import { createTerrainRenderKit } from "./kits/terrain-render-kit/index.js";

export {
  createParticleRenderKit,
  createTrailRenderKit,
  createDecalRenderKit,
  createBillboardRenderKit,
  createFoliageRenderKit,
  createVolumetricRenderKit,
  createFogRenderKit,
  createCloudRenderKit,
  createWaterRenderKit,
  createTerrainRenderKit
};
export { RENDER_EFFECTS_KIT_MANIFESTS, renderEffectsSubdomainManifest } from "./effects-manifests.js";

export function createRenderEffectsDomain(config = {}) {
  return [
    createParticleRenderKit(config.particleRender),
    createTrailRenderKit(config.trailRender),
    createDecalRenderKit(config.decalRender),
    createBillboardRenderKit(config.billboardRender),
    createFoliageRenderKit(config.foliageRender),
    createVolumetricRenderKit(config.volumetricRender),
    createFogRenderKit(config.fogRender),
    createCloudRenderKit(config.cloudRender),
    createWaterRenderKit(config.waterRender),
    createTerrainRenderKit(config.terrainRender)
  ];
}
