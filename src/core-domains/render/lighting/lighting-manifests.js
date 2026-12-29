import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:lighting";
const requires = ["n:render", "render:material-parameter"];
const proofReferences = ["tests/core-domains/core-render-execution.mjs"];

export const RENDER_LIGHTING_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "light-baking-kit", domainPath, apiName: "renderLightBaking",
    responsibility: "Bake occluded direct and energy-bounded multi-bounce diffuse lighting samples.",
    provides: ["render:light-baking"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/light-baking-kit/index.js",
    exportName: "createLightBakingKit", publicSubpath: "./domains/render/lighting/light-baking"
  }),
  atomicKit({
    stateless: true, id: "irradiance-probe-kit", domainPath, apiName: "renderIrradianceProbe",
    responsibility: "Sample a world-space irradiance lattice.",
    provides: ["render:irradiance-probe"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/irradiance-probe-kit/index.js",
    exportName: "createIrradianceProbeKit", publicSubpath: "./domains/render/lighting/irradiance-probe"
  }),
  atomicKit({
    stateless: true, id: "light-blending-kit", domainPath, apiName: "renderLightBlending",
    responsibility: "Blend linear light samples by weight.",
    provides: ["render:light-blending"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/light-blending-kit/index.js",
    exportName: "createLightBlendingKit", publicSubpath: "./domains/render/lighting/light-blending"
  }),
  atomicKit({
    stateless: true, id: "light-binding-kit", domainPath, apiName: "renderLightBinding",
    responsibility: "Bind diffuse Material parameters to a light set.",
    provides: ["n:render:lighting", "render:light-binding"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/light-binding-kit/index.js",
    exportName: "createLightBindingKit", publicSubpath: "./domains/render/lighting/light-binding"
  }),
  atomicKit({
    stateless: true, id: "directional-light-kit", domainPath, apiName: "renderDirectionalLight",
    responsibility: "Sample directional irradiance.",
    provides: ["render:directional-light"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/directional-light-kit/index.js",
    exportName: "createDirectionalLightKit", publicSubpath: "./domains/render/lighting/directional-light"
  }),
  atomicKit({
    stateless: true, id: "point-light-kit", domainPath, apiName: "renderPointLight",
    responsibility: "Sample range-limited point lighting.",
    provides: ["render:point-light"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/point-light-kit/index.js",
    exportName: "createPointLightKit", publicSubpath: "./domains/render/lighting/point-light"
  }),
  atomicKit({
    stateless: true, id: "spot-light-kit", domainPath, apiName: "renderSpotLight",
    responsibility: "Sample conical spot lighting.",
    provides: ["render:spot-light"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/spot-light-kit/index.js",
    exportName: "createSpotLightKit", publicSubpath: "./domains/render/lighting/spot-light"
  }),
  atomicKit({
    stateless: true, id: "area-light-kit", domainPath, apiName: "renderAreaLight",
    responsibility: "Integrate rectangular emitters by quadrature.",
    provides: ["render:area-light"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/area-light-kit/index.js",
    exportName: "createAreaLightKit", publicSubpath: "./domains/render/lighting/area-light"
  }),
  atomicKit({
    stateless: true, id: "ambient-light-kit", domainPath, apiName: "renderAmbientLight",
    responsibility: "Sample ambient irradiance.",
    provides: ["render:ambient-light"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/ambient-light-kit/index.js",
    exportName: "createAmbientLightKit", publicSubpath: "./domains/render/lighting/ambient-light"
  }),
  atomicKit({
    stateless: true, id: "light-cluster-kit", domainPath, apiName: "renderLightCluster",
    responsibility: "Partition finite lights across cluster volumes.",
    provides: ["render:light-cluster"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/light-cluster-kit/index.js",
    exportName: "createLightClusterKit", publicSubpath: "./domains/render/lighting/light-cluster"
  }),
  atomicKit({
    stateless: true, id: "shadow-caster-kit", domainPath, apiName: "renderShadowCaster",
    responsibility: "Select eligible shadow casters.",
    provides: ["render:shadow-caster"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/shadow-caster-kit/index.js",
    exportName: "createShadowCasterKit", publicSubpath: "./domains/render/lighting/shadow-caster"
  }),
  atomicKit({
    stateless: true, id: "shadow-map-kit", domainPath, apiName: "renderShadowMap",
    responsibility: "Compare receiver depth with a shadow texel.",
    provides: ["render:shadow-map"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/shadow-map-kit/index.js",
    exportName: "createShadowMapKit", publicSubpath: "./domains/render/lighting/shadow-map"
  }),
  atomicKit({
    stateless: true, id: "cascaded-shadow-kit", domainPath, apiName: "renderCascadedShadow",
    responsibility: "Select a depth cascade.",
    provides: ["render:cascaded-shadow"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/cascaded-shadow-kit/index.js",
    exportName: "createCascadedShadowKit", publicSubpath: "./domains/render/lighting/cascaded-shadow"
  }),
  atomicKit({
    stateless: true, id: "contact-shadow-kit", domainPath, apiName: "renderContactShadow",
    responsibility: "Evaluate contact visibility along a depth trace.",
    provides: ["render:contact-shadow"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/contact-shadow-kit/index.js",
    exportName: "createContactShadowKit", publicSubpath: "./domains/render/lighting/contact-shadow"
  }),
  atomicKit({
    stateless: true, id: "light-culling-kit", domainPath, apiName: "renderLightCulling",
    responsibility: "Cull lights against bounding spheres.",
    provides: ["render:light-culling"], proofReferences,
    module: "./src/core-domains/render/lighting/kits/light-culling-kit/index.js",
    exportName: "createLightCullingKit", publicSubpath: "./domains/render/lighting/light-culling"
  }),
]);

export const renderLightingSubdomainManifest = domainNode({
  id: "render-lighting-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Lighting", responsibility: "Evaluate material lighting, light sets and shadow visibility.",
  owns: ["Evaluate material lighting, light sets and shadow visibility"], forbiddenResponsibilities: ["authoring light descriptors and GPU ownership"],
  requires, provides: RENDER_LIGHTING_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
