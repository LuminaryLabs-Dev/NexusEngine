import { createLightBakingKit } from "./kits/light-baking-kit/index.js";
import { createIrradianceProbeKit } from "./kits/irradiance-probe-kit/index.js";
import { createLightBlendingKit } from "./kits/light-blending-kit/index.js";
import { createLightBindingKit } from "./kits/light-binding-kit/index.js";
import { createDirectionalLightKit } from "./kits/directional-light-kit/index.js";
import { createPointLightKit } from "./kits/point-light-kit/index.js";
import { createSpotLightKit } from "./kits/spot-light-kit/index.js";
import { createAreaLightKit } from "./kits/area-light-kit/index.js";
import { createAmbientLightKit } from "./kits/ambient-light-kit/index.js";
import { createLightClusterKit } from "./kits/light-cluster-kit/index.js";
import { createShadowCasterKit } from "./kits/shadow-caster-kit/index.js";
import { createShadowMapKit } from "./kits/shadow-map-kit/index.js";
import { createCascadedShadowKit } from "./kits/cascaded-shadow-kit/index.js";
import { createContactShadowKit } from "./kits/contact-shadow-kit/index.js";
import { createLightCullingKit } from "./kits/light-culling-kit/index.js";

export {
  createLightBakingKit,
  createIrradianceProbeKit,
  createLightBlendingKit,
  createLightBindingKit,
  createDirectionalLightKit,
  createPointLightKit,
  createSpotLightKit,
  createAreaLightKit,
  createAmbientLightKit,
  createLightClusterKit,
  createShadowCasterKit,
  createShadowMapKit,
  createCascadedShadowKit,
  createContactShadowKit,
  createLightCullingKit
};
export { RENDER_LIGHTING_KIT_MANIFESTS, renderLightingSubdomainManifest } from "./lighting-manifests.js";

export function createRenderLightingDomain(config = {}) {
  return [
    createLightBakingKit(config.lightBaking),
    createIrradianceProbeKit(config.irradianceProbe),
    createLightBlendingKit(config.lightBlending),
    createLightBindingKit(config.lightBinding),
    createDirectionalLightKit(config.directionalLight),
    createPointLightKit(config.pointLight),
    createSpotLightKit(config.spotLight),
    createAreaLightKit(config.areaLight),
    createAmbientLightKit(config.ambientLight),
    createLightClusterKit(config.lightCluster),
    createShadowCasterKit(config.shadowCaster),
    createShadowMapKit(config.shadowMap),
    createCascadedShadowKit(config.cascadedShadow),
    createContactShadowKit(config.contactShadow),
    createLightCullingKit(config.lightCulling)
  ];
}

export { lightCulling, lightCluster, distantIllumination, diffuseBounce, areaLightSamples } from "./lighting.js";

export * from "./irradiance.js";
