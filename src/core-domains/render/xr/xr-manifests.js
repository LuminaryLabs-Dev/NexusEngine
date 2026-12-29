import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:xr";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_XR_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "xr-render-device-kit", domainPath, apiName: "renderXrRenderDevice",
    responsibility: "Evaluate xr render device for portable XR frame and swapchain contracts.",
    provides: ["n:render:xr", "render:xr-render-device"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-render-device-kit/index.js", exportName: "createXrRenderDeviceKit",
    publicSubpath: "./domains/render/xr/xr-render-device"
  }),
  atomicKit({
    stateless: true, id: "xr-view-kit", domainPath, apiName: "renderXrView",
    responsibility: "Evaluate xr view for portable XR frame and swapchain contracts.",
    provides: ["render:xr-view"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-view-kit/index.js", exportName: "createXrViewKit",
    publicSubpath: "./domains/render/xr/xr-view"
  }),
  atomicKit({
    stateless: true, id: "xr-swapchain-kit", domainPath, apiName: "renderXrSwapchain",
    responsibility: "Evaluate xr swapchain for portable XR frame and swapchain contracts.",
    provides: ["render:xr-swapchain"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-swapchain-kit/index.js", exportName: "createXrSwapchainKit",
    publicSubpath: "./domains/render/xr/xr-swapchain"
  }),
  atomicKit({
    stateless: true, id: "xr-frame-timing-kit", domainPath, apiName: "renderXrFrameTiming",
    responsibility: "Evaluate xr frame timing for portable XR frame and swapchain contracts.",
    provides: ["render:xr-frame-timing"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-frame-timing-kit/index.js", exportName: "createXrFrameTimingKit",
    publicSubpath: "./domains/render/xr/xr-frame-timing"
  }),
  atomicKit({
    stateless: true, id: "xr-compositor-kit", domainPath, apiName: "renderXrCompositor",
    responsibility: "Validate stereo frame submissions and compose ready XR swapchain images.",
    provides: ["render:xr-compositor"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-compositor-kit/index.js", exportName: "createXrCompositorKit",
    publicSubpath: "./domains/render/xr/xr-compositor"
  }),
  atomicKit({
    stateless: true, id: "xr-foveation-kit", domainPath, apiName: "renderXrFoveation",
    responsibility: "Evaluate xr foveation for portable XR frame and swapchain contracts.",
    provides: ["render:xr-foveation"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-foveation-kit/index.js", exportName: "createXrFoveationKit",
    publicSubpath: "./domains/render/xr/xr-foveation"
  }),
  atomicKit({
    stateless: true, id: "xr-multiview-kit", domainPath, apiName: "renderXrMultiview",
    responsibility: "Evaluate xr multiview for portable XR frame and swapchain contracts.",
    provides: ["render:xr-multiview"], proofReferences,
    module: "./src/core-domains/render/xr/kits/xr-multiview-kit/index.js", exportName: "createXrMultiviewKit",
    publicSubpath: "./domains/render/xr/xr-multiview"
  }),
]);
export const renderXrSubdomainManifest = domainNode({
  id: "render-xr-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Xr", responsibility: "Own portable XR frame and swapchain contracts.",
  owns: ["portable XR frame and swapchain contracts"], forbiddenResponsibilities: ["native handles", "authored world state"],
  requires, provides: RENDER_XR_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
