export * from "./operations.js";
export * from "./diagnostics-manifests.js";
import { createRenderCapabilityReportKit } from "./kits/render-capability-report-kit/index.js";
export { createRenderCapabilityReportKit };
import { createRenderDeviceReportKit } from "./kits/render-device-report-kit/index.js";
export { createRenderDeviceReportKit };
import { createRenderResourceReportKit } from "./kits/render-resource-report-kit/index.js";
export { createRenderResourceReportKit };
import { createRenderFrameProofKit } from "./kits/render-frame-proof-kit/index.js";
export { createRenderFrameProofKit };
import { createRenderPassReportKit } from "./kits/render-pass-report-kit/index.js";
export { createRenderPassReportKit };
import { createRenderShaderReportKit } from "./kits/render-shader-report-kit/index.js";
export { createRenderShaderReportKit };
import { createRenderMemoryReportKit } from "./kits/render-memory-report-kit/index.js";
export { createRenderMemoryReportKit };
import { createRenderPerformanceKit } from "./kits/render-performance-kit/index.js";
export { createRenderPerformanceKit };
import { createRenderGpuTimingKit } from "./kits/render-gpu-timing-kit/index.js";
export { createRenderGpuTimingKit };
import { createRenderErrorReportKit } from "./kits/render-error-report-kit/index.js";
export { createRenderErrorReportKit };
import { createRenderDebugDrawKit } from "./kits/render-debug-draw-kit/index.js";
export { createRenderDebugDrawKit };

export function createRenderDiagnosticsDomain(config = {}) {
  return [
    createRenderCapabilityReportKit(config.renderCapabilityReport),
    createRenderDeviceReportKit(config.renderDeviceReport),
    createRenderResourceReportKit(config.renderResourceReport),
    createRenderFrameProofKit(config.renderFrameProof),
    createRenderPassReportKit(config.renderPassReport),
    createRenderShaderReportKit(config.renderShaderReport),
    createRenderMemoryReportKit(config.renderMemoryReport),
    createRenderPerformanceKit(config.renderPerformance),
    createRenderGpuTimingKit(config.renderGpuTiming),
    createRenderErrorReportKit(config.renderErrorReport),
    createRenderDebugDrawKit(config.renderDebugDraw)
  ];
}
