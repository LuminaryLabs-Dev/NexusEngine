import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:capture";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_CAPTURE_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "render-capture-kit", domainPath, apiName: "renderCapture",
    responsibility: "Evaluate render capture for portable RGBA frame extraction.",
    provides: ["n:render:capture", "render:render-capture"], proofReferences,
    module: "./src/core-domains/render/capture/kits/render-capture-kit/index.js", exportName: "createRenderCaptureKit",
    publicSubpath: "./domains/render/capture/render-capture"
  }),
  atomicKit({
    stateless: true, id: "screenshot-kit", domainPath, apiName: "renderScreenshot",
    responsibility: "Evaluate screenshot for portable RGBA frame extraction.",
    provides: ["render:screenshot"], proofReferences,
    module: "./src/core-domains/render/capture/kits/screenshot-kit/index.js", exportName: "createScreenshotKit",
    publicSubpath: "./domains/render/capture/screenshot"
  }),
  atomicKit({
    stateless: true, id: "video-frame-kit", domainPath, apiName: "renderVideoFrame",
    responsibility: "Evaluate video frame for portable RGBA frame extraction.",
    provides: ["render:video-frame"], proofReferences,
    module: "./src/core-domains/render/capture/kits/video-frame-kit/index.js", exportName: "createVideoFrameKit",
    publicSubpath: "./domains/render/capture/video-frame"
  }),
  atomicKit({
    stateless: true, id: "multi-view-capture-kit", domainPath, apiName: "renderMultiViewCapture",
    responsibility: "Evaluate multi view capture for portable RGBA frame extraction.",
    provides: ["render:multi-view-capture"], proofReferences,
    module: "./src/core-domains/render/capture/kits/multi-view-capture-kit/index.js", exportName: "createMultiViewCaptureKit",
    publicSubpath: "./domains/render/capture/multi-view-capture"
  }),
  atomicKit({
    stateless: true, id: "render-readback-kit", domainPath, apiName: "renderReadback",
    responsibility: "Evaluate render readback for portable RGBA frame extraction.",
    provides: ["render:render-readback"], proofReferences,
    module: "./src/core-domains/render/capture/kits/render-readback-kit/index.js", exportName: "createRenderReadbackKit",
    publicSubpath: "./domains/render/capture/render-readback"
  }),
  atomicKit({
    stateless: true, id: "capture-integrity-kit", domainPath, apiName: "renderCaptureIntegrity",
    responsibility: "Evaluate capture integrity for portable RGBA frame extraction.",
    provides: ["render:capture-integrity"], proofReferences,
    module: "./src/core-domains/render/capture/kits/capture-integrity-kit/index.js", exportName: "createCaptureIntegrityKit",
    publicSubpath: "./domains/render/capture/capture-integrity"
  }),
]);
export const renderCaptureSubdomainManifest = domainNode({
  id: "render-capture-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Capture", responsibility: "Own portable RGBA frame extraction.",
  owns: ["portable RGBA frame extraction"], forbiddenResponsibilities: ["native handles", "authored world state"],
  requires, provides: RENDER_CAPTURE_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
