import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:effects";
const requires = ["n:render", "render:render-graph","render:terrain-geometry"];
const proofReferences = ["tests/core-domains/core-render-motion.mjs"];

export const RENDER_EFFECTS_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "particle-render-kit", domainPath, apiName: "renderParticleRender", requires,
    responsibility: "Evaluate live particle positions.",
    provides: ["n:render:effects", "render:particle-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/particle-render-kit/index.js",
    exportName: "createParticleRenderKit", publicSubpath: "./domains/render/effects/particle-render"
  }),
  atomicKit({
    id: "trail-render-kit", domainPath, apiName: "renderTrailRender", requires,
    responsibility: "Build an indexed trail ribbon.",
    provides: ["render:trail-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/trail-render-kit/index.js",
    exportName: "createTrailRenderKit", publicSubpath: "./domains/render/effects/trail-render"
  }),
  atomicKit({
    id: "decal-render-kit", domainPath, apiName: "renderDecalRender", requires,
    responsibility: "Project a decal inside local bounds.",
    provides: ["render:decal-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/decal-render-kit/index.js",
    exportName: "createDecalRenderKit", publicSubpath: "./domains/render/effects/decal-render"
  }),
  atomicKit({
    id: "billboard-render-kit", domainPath, apiName: "renderBillboardRender", requires,
    responsibility: "Construct a camera-facing quad.",
    provides: ["render:billboard-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/billboard-render-kit/index.js",
    exportName: "createBillboardRenderKit", publicSubpath: "./domains/render/effects/billboard-render"
  }),
  atomicKit({
    id: "foliage-render-kit", domainPath, apiName: "renderFoliageRender", requires,
    responsibility: "Displace foliage with a weighted wind phase.",
    provides: ["render:foliage-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/foliage-render-kit/index.js",
    exportName: "createFoliageRenderKit", publicSubpath: "./domains/render/effects/foliage-render"
  }),
  atomicKit({
    id: "volumetric-render-kit", domainPath, apiName: "renderVolumetricRender", requires,
    responsibility: "Integrate volume transmittance.",
    provides: ["render:volumetric-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/volumetric-render-kit/index.js",
    exportName: "createVolumetricRenderKit", publicSubpath: "./domains/render/effects/volumetric-render"
  }),
  atomicKit({
    id: "fog-render-kit", domainPath, apiName: "renderFogRender", requires,
    responsibility: "Mix fog by optical depth.",
    provides: ["render:fog-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/fog-render-kit/index.js",
    exportName: "createFogRenderKit", publicSubpath: "./domains/render/effects/fog-render"
  }),
  atomicKit({
    id: "cloud-render-kit", domainPath, apiName: "renderCloudRender", requires,
    responsibility: "Composite cloud density layers.",
    provides: ["render:cloud-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/cloud-render-kit/index.js",
    exportName: "createCloudRenderKit", publicSubpath: "./domains/render/effects/cloud-render"
  }),
  atomicKit({
    id: "water-render-kit", domainPath, apiName: "renderWaterRender", requires,
    responsibility: "Shade a water surface with Fresnel reflection.",
    provides: ["render:water-render"], proofReferences,
    module: "./src/core-domains/render/effects/kits/water-render-kit/index.js",
    exportName: "createWaterRenderKit", publicSubpath: "./domains/render/effects/water-render"
  }),
  atomicKit({
    id: "terrain-render-kit", domainPath, apiName: "renderTerrainRender", requires,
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
