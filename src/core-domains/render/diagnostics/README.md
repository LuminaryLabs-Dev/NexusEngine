<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Diagnostics · `n:render:diagnostics`

Own observed rendering metrics.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:diagnostics render-capability-report-kit` from the checkout root. Look for `createRenderCapabilityReportKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-flight.mjs](../../../../tests/core-domains/core-render-flight.mjs)

Public entry   `nexusengine/domains/render/diagnostics`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-capability-report-kit`](kits/render-capability-report-kit/index.js) | `createRenderCapabilityReportKit` from `nexusengine/domains/render/diagnostics/render-capability-report` | None declared |
| [`render-device-report-kit`](kits/render-device-report-kit/index.js) | `createRenderDeviceReportKit` from `nexusengine/domains/render/diagnostics/render-device-report` | None declared |
| [`render-resource-report-kit`](kits/render-resource-report-kit/index.js) | `createRenderResourceReportKit` from `nexusengine/domains/render/diagnostics/render-resource-report` | None declared |
| [`render-frame-proof-kit`](kits/render-frame-proof-kit/index.js) | `createRenderFrameProofKit` from `nexusengine/domains/render/diagnostics/render-frame-proof` | None declared |
| [`render-pass-report-kit`](kits/render-pass-report-kit/index.js) | `createRenderPassReportKit` from `nexusengine/domains/render/diagnostics/render-pass-report` | None declared |
| [`render-shader-report-kit`](kits/render-shader-report-kit/index.js) | `createRenderShaderReportKit` from `nexusengine/domains/render/diagnostics/render-shader-report` | None declared |
| [`render-memory-report-kit`](kits/render-memory-report-kit/index.js) | `createRenderMemoryReportKit` from `nexusengine/domains/render/diagnostics/render-memory-report` | None declared |
| [`render-performance-kit`](kits/render-performance-kit/index.js) | `createRenderPerformanceKit` from `nexusengine/domains/render/diagnostics/render-performance` | None declared |
| [`render-gpu-timing-kit`](kits/render-gpu-timing-kit/index.js) | `createRenderGpuTimingKit` from `nexusengine/domains/render/diagnostics/render-gpu-timing` | None declared |
| [`render-error-report-kit`](kits/render-error-report-kit/index.js) | `createRenderErrorReportKit` from `nexusengine/domains/render/diagnostics/render-error-report` | None declared |
| [`render-debug-draw-kit`](kits/render-debug-draw-kit/index.js) | `createRenderDebugDrawKit` from `nexusengine/domains/render/diagnostics/render-debug-draw` | None declared |

For a Sequence, inspect `renderCapabilityReport.evaluate` from `render-capability-report-kit`. Match its ports before binding a step.

- Inputs — `entry (data)`, `required (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world state, native handles.
<!-- End generated domain guide. -->
