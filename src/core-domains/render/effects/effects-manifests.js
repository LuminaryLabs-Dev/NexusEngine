import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:effects";
const requires = ["n:render", "render:render-graph","render:terrain-geometry"];
const proofReferences = ["tests/core-domains/core-render-motion.mjs"];

export const RENDER_EFFECTS_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "particle-render-kit", domainPath, apiName: "renderParticleRender",
    responsibility: "Evaluate live particle positions.",
    provides: ["n:render:effects", "render:particle-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/particle-render-kit/index.js",
    exportName: "createParticleRenderKit", publicSubpath: "./domains/render/effects/particle-render"
  }),
  atomicKit({
    stateless: true, id: "trail-render-kit", domainPath, apiName: "renderTrailRender",
    responsibility: "Build an indexed trail ribbon.",
    provides: ["render:trail-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/trail-render-kit/index.js",
    exportName: "createTrailRenderKit", publicSubpath: "./domains/render/effects/trail-render"
  }),
  atomicKit({
    stateless: true, id: "decal-render-kit", domainPath, apiName: "renderDecalRender",
    responsibility: "Project a decal inside local bounds.",
    provides: ["render:decal-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/decal-render-kit/index.js",
    exportName: "createDecalRenderKit", publicSubpath: "./domains/render/effects/decal-render"
  }),
  atomicKit({
    stateless: true, id: "billboard-render-kit", domainPath, apiName: "renderBillboardRender",
    responsibility: "Construct a camera-facing quad.",
    provides: ["render:billboard-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/billboard-render-kit/index.js",
    exportName: "createBillboardRenderKit", publicSubpath: "./domains/render/effects/billboard-render"
  }),
  atomicKit({
    stateless: true, id: "foliage-render-kit", domainPath, apiName: "renderFoliageRender",
    responsibility: "Displace foliage with a weighted wind phase.",
    provides: ["render:foliage-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/foliage-render-kit/index.js",
    exportName: "createFoliageRenderKit", publicSubpath: "./domains/render/effects/foliage-render"
  }),
  atomicKit({
    stateless: true, id: "volumetric-render-kit", domainPath, apiName: "renderVolumetricRender",
    responsibility: "Integrate volume transmittance.",
    provides: ["render:volumetric-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/volumetric-render-kit/index.js",
    exportName: "createVolumetricRenderKit", publicSubpath: "./domains/render/effects/volumetric-render"
  }),
  atomicKit({
    stateless: true, id: "fog-render-kit", domainPath, apiName: "renderFogRender",
    responsibility: "Mix fog by optical depth.",
    provides: ["render:fog-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/fog-render-kit/index.js",
    exportName: "createFogRenderKit", publicSubpath: "./domains/render/effects/fog-render"
  }),
  atomicKit({
    stateless: true, id: "cloud-render-kit", domainPath, apiName: "renderCloudRender",
    responsibility: "Composite cloud density layers.",
    provides: ["render:cloud-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/cloud-render-kit/index.js",
    exportName: "createCloudRenderKit", publicSubpath: "./domains/render/effects/cloud-render"
  }),
  atomicKit({
    stateless: true, id: "water-render-kit", domainPath, apiName: "renderWaterRender",
    responsibility: "Shade a water surface with Fresnel reflection.",
    provides: ["render:water-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/water-render-kit/index.js",
    exportName: "createWaterRenderKit", publicSubpath: "./domains/render/effects/water-render"
  }),
  atomicKit({
    stateless: true, id: "terrain-render-kit", domainPath, apiName: "renderTerrainRender",
    responsibility: "Build terrain geometry with vertex slope attributes.",
    provides: ["render:terrain-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/terrain-render-kit/index.js",
    exportName: "createTerrainRenderKit", publicSubpath: "./domains/render/effects/terrain-render"
  }),
]);

export const renderEffectsSubdomainManifest = domainNode({
  id: "render-effects-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Effects", responsibility: "Prepare effect samples and graph passes.",
  owns: ["Prepare effect samples and graph passes"], forbiddenResponsibilities: ["world simulation or GPU lifetime"],
  requires, provides: RENDER_EFFECTS_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
