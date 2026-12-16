import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:diagnostics";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_DIAGNOSTICS_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "render-capability-report-kit", domainPath, apiName: "renderCapabilityReport", requires,
    responsibility: "Evaluate render capability report for observed rendering metrics.",
    provides: ["n:render:diagnostics", "render:render-capability-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-capability-report-kit/index.js", exportName: "createRenderCapabilityReportKit",
    publicSubpath: "./domains/render/diagnostics/render-capability-report"
  }),
  atomicKit({
    id: "render-device-report-kit", domainPath, apiName: "renderDeviceReport", requires,
    responsibility: "Evaluate render device report for observed rendering metrics.",
    provides: ["render:render-device-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-device-report-kit/index.js", exportName: "createRenderDeviceReportKit",
    publicSubpath: "./domains/render/diagnostics/render-device-report"
  }),
  atomicKit({
    id: "render-resource-report-kit", domainPath, apiName: "renderResourceReport", requires,
    responsibility: "Evaluate render resource report for observed rendering metrics.",
    provides: ["render:render-resource-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-resource-report-kit/index.js", exportName: "createRenderResourceReportKit",
    publicSubpath: "./domains/render/diagnostics/render-resource-report"
  }),
  atomicKit({
    id: "render-frame-proof-kit", domainPath, apiName: "renderFrameProof", requires,
    responsibility: "Evaluate render frame proof for observed rendering metrics.",
    provides: ["render:render-frame-proof"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-frame-proof-kit/index.js", exportName: "createRenderFrameProofKit",
    publicSubpath: "./domains/render/diagnostics/render-frame-proof"
  }),
  atomicKit({
    id: "render-pass-report-kit", domainPath, apiName: "renderPassReport", requires,
    responsibility: "Evaluate render pass report for observed rendering metrics.",
    provides: ["render:render-pass-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-pass-report-kit/index.js", exportName: "createRenderPassReportKit",
    publicSubpath: "./domains/render/diagnostics/render-pass-report"
  }),
  atomicKit({
    id: "render-shader-report-kit", domainPath, apiName: "renderShaderReport", requires,
    responsibility: "Evaluate render shader report for observed rendering metrics.",
    provides: ["render:render-shader-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-shader-report-kit/index.js", exportName: "createRenderShaderReportKit",
    publicSubpath: "./domains/render/diagnostics/render-shader-report"
  }),
  atomicKit({
    id: "render-memory-report-kit", domainPath, apiName: "renderMemoryReport", requires,
    responsibility: "Evaluate render memory report for observed rendering metrics.",
    provides: ["render:render-memory-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-memory-report-kit/index.js", exportName: "createRenderMemoryReportKit",
    publicSubpath: "./domains/render/diagnostics/render-memory-report"
  }),
  atomicKit({
    id: "render-performance-kit", domainPath, apiName: "renderPerformance", requires,
    responsibility: "Evaluate render performance for observed rendering metrics.",
    provides: ["render:render-performance"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-performance-kit/index.js", exportName: "createRenderPerformanceKit",
    publicSubpath: "./domains/render/diagnostics/render-performance"
  }),
  atomicKit({
    id: "render-gpu-timing-kit", domainPath, apiName: "renderGpuTiming", requires,
    responsibility: "Evaluate render gpu timing for observed rendering metrics.",
    provides: ["render:render-gpu-timing"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-gpu-timing-kit/index.js", exportName: "createRenderGpuTimingKit",
    publicSubpath: "./domains/render/diagnostics/render-gpu-timing"
  }),
  atomicKit({
    id: "render-error-report-kit", domainPath, apiName: "renderErrorReport", requires,
    responsibility: "Evaluate render error report for observed rendering metrics.",
    provides: ["render:render-error-report"], proofReferences,
    module: "./src/core-domains/render/diagnostics/kits/render-error-report-kit/index.js", exportName: "createRenderErrorReportKit",
    publicSubpath: "./domains/render/diagnostics/render-error-report"
  }),
  atomicKit({
    id: "render-debug-draw-kit", domainPath, apiName: "renderDebugDraw", requires,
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
