<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Xr · `n:render:xr`

Own portable XR frame and swapchain contracts.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:xr xr-render-device-kit` from the checkout root. Look for `createXrRenderDeviceKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-flight.mjs](../../../../tests/core-domains/core-render-flight.mjs)

Public entry   `nexusengine/domains/render/xr`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`xr-render-device-kit`](kits/xr-render-device-kit/index.js) | `createXrRenderDeviceKit` from `nexusengine/domains/render/xr/xr-render-device` | None declared |
| [`xr-view-kit`](kits/xr-view-kit/index.js) | `createXrViewKit` from `nexusengine/domains/render/xr/xr-view` | None declared |
| [`xr-swapchain-kit`](kits/xr-swapchain-kit/index.js) | `createXrSwapchainKit` from `nexusengine/domains/render/xr/xr-swapchain` | None declared |
| [`xr-frame-timing-kit`](kits/xr-frame-timing-kit/index.js) | `createXrFrameTimingKit` from `nexusengine/domains/render/xr/xr-frame-timing` | None declared |
| [`xr-compositor-kit`](kits/xr-compositor-kit/index.js) | `createXrCompositorKit` from `nexusengine/domains/render/xr/xr-compositor` | None declared |
| [`xr-foveation-kit`](kits/xr-foveation-kit/index.js) | `createXrFoveationKit` from `nexusengine/domains/render/xr/xr-foveation` | None declared |
| [`xr-multiview-kit`](kits/xr-multiview-kit/index.js) | `createXrMultiviewKit` from `nexusengine/domains/render/xr/xr-multiview` | None declared |

For a Sequence, inspect `renderXrRenderDevice.evaluate` from `xr-render-device-kit`. Match its ports before binding a step.

- Inputs — `input (data)`, `format (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world state, native handles.
<!-- End generated domain guide. -->
