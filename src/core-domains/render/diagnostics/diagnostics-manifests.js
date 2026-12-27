import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:diagnostics";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_DIAGNOSTICS_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "render-capability-report-kit", domainPath, apiName: "renderCapabilityReport",
    responsibility: "Evaluate render capability report for observed rendering metrics.",
    provides: ["n:render:diagnostics", "render:render-capability-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-capability-report-kit/index.js", exportName: "createRenderCapabilityReportKit",
    publicSubpath: "./domains/render/diagnostics/render-capability-report"
  }),
  atomicKit({
    stateless: true, id: "render-device-report-kit", domainPath, apiName: "renderDeviceReport",
    responsibility: "Evaluate render device report for observed rendering metrics.",
    provides: ["render:render-device-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-device-report-kit/index.js", exportName: "createRenderDeviceReportKit",
    publicSubpath: "./domains/render/diagnostics/render-device-report"
  }),
  atomicKit({
    stateless: true, id: "render-resource-report-kit", domainPath, apiName: "renderResourceReport",
    responsibility: "Evaluate render resource report for observed rendering metrics.",
    provides: ["render:render-resource-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-resource-report-kit/index.js", exportName: "createRenderResourceReportKit",
    publicSubpath: "./domains/render/diagnostics/render-resource-report"
  }),
  atomicKit({
    stateless: true, id: "render-frame-proof-kit", domainPath, apiName: "renderFrameProof",
    responsibility: "Evaluate render frame proof for observed rendering metrics.",
    provides: ["render:render-frame-proof"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-frame-proof-kit/index.js", exportName: "createRenderFrameProofKit",
    publicSubpath: "./domains/render/diagnostics/render-frame-proof"
  }),
  atomicKit({
    stateless: true, id: "render-pass-report-kit", domainPath, apiName: "renderPassReport",
    responsibility: "Evaluate render pass report for observed rendering metrics.",
    provides: ["render:render-pass-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-pass-report-kit/index.js", exportName: "createRenderPassReportKit",
    publicSubpath: "./domains/render/diagnostics/render-pass-report"
  }),
  atomicKit({
    stateless: true, id: "render-shader-report-kit", domainPath, apiName: "renderShaderReport",
    responsibility: "Evaluate render shader report for observed rendering metrics.",
    provides: ["render:render-shader-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-shader-report-kit/index.js", exportName: "createRenderShaderReportKit",
    publicSubpath: "./domains/render/diagnostics/render-shader-report"
  }),
  atomicKit({
    stateless: true, id: "render-memory-report-kit", domainPath, apiName: "renderMemoryReport",
    responsibility: "Evaluate render memory report for observed rendering metrics.",
    provides: ["render:render-memory-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-memory-report-kit/index.js", exportName: "createRenderMemoryReportKit",
    publicSubpath: "./domains/render/diagnostics/render-memory-report"
  }),
  atomicKit({
    stateless: true, id: "render-performance-kit", domainPath, apiName: "renderPerformance",
    responsibility: "Evaluate render performance for observed rendering metrics.",
    provides: ["render:render-performance"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-performance-kit/index.js", exportName: "createRenderPerformanceKit",
    publicSubpath: "./domains/render/diagnostics/render-performance"
  }),
  atomicKit({
    stateless: true, id: "render-gpu-timing-kit", domainPath, apiName: "renderGpuTiming",
    responsibility: "Evaluate render gpu timing for observed rendering metrics.",
    provides: ["render:render-gpu-timing"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-gpu-timing-kit/index.js", exportName: "createRenderGpuTimingKit",
    publicSubpath: "./domains/render/diagnostics/render-gpu-timing"
  }),
  atomicKit({
    stateless: true, id: "render-error-report-kit", domainPath, apiName: "renderErrorReport",
    responsibility: "Evaluate render error report for observed rendering metrics.",
    provides: ["render:render-error-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-error-report-kit/index.js", exportName: "createRenderErrorReportKit",
    publicSubpath: "./domains/render/diagnostics/render-error-report"
  }),
  atomicKit({
    stateless: true, id: "render-debug-draw-kit", domainPath, apiName: "renderDebugDraw",
    responsibility: "Evaluate render debug draw for observed rendering metrics.",
    provides: ["render:render-debug-draw"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-debug-draw-kit/index.js", exportName: "createRenderDebugDrawKit",
    publicSubpath: "./domains/render/diagnostics/render-debug-draw"
  }),
]);
export const renderDiagnosticsSubdomainManifest = domainNode({
  id: "render-diagnostics-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Diagnostics", responsibility: "Own observed rendering metrics.",
  owns: ["observed rendering metrics"], forbiddenResponsibilities: ["native handles", "authored world state"],
  requires, provides: RENDER_DIAGNOSTICS_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
