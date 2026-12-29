<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Capture · `n:render:capture`

Own portable RGBA frame extraction.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:capture render-capture-kit` from the checkout root. Look for `createRenderCaptureKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-flight.mjs](../../../../tests/core-domains/core-render-flight.mjs)

Public entry   `nexusengine/domains/render/capture`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-capture-kit`](kits/render-capture-kit/index.js) | `createRenderCaptureKit` from `nexusengine/domains/render/capture/render-capture` | None declared |
| [`screenshot-kit`](kits/screenshot-kit/index.js) | `createScreenshotKit` from `nexusengine/domains/render/capture/screenshot` | None declared |
| [`video-frame-kit`](kits/video-frame-kit/index.js) | `createVideoFrameKit` from `nexusengine/domains/render/capture/video-frame` | None declared |
| [`multi-view-capture-kit`](kits/multi-view-capture-kit/index.js) | `createMultiViewCaptureKit` from `nexusengine/domains/render/capture/multi-view-capture` | None declared |
| [`render-readback-kit`](kits/render-readback-kit/index.js) | `createRenderReadbackKit` from `nexusengine/domains/render/capture/render-readback` | None declared |
| [`capture-integrity-kit`](kits/capture-integrity-kit/index.js) | `createCaptureIntegrityKit` from `nexusengine/domains/render/capture/capture-integrity` | None declared |

For a Sequence, inspect `renderCapture.evaluate` from `render-capture-kit`. Match its ports before binding a step.

- Inputs — `frame (data)`, `image (data)`, `viewId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world state, native handles.
<!-- End generated domain guide. -->
