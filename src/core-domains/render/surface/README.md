<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Surface · `n:render:surface`

Own portable output-surface descriptors, logical regions, format choices, and deterministic transition intents.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:surface render-surface-kit` from the checkout root. Look for `createRenderSurfaceKit` and its public entry.

- Required tokens — `n:render`, `render:device-contract`, `render:device-lifecycle`, `render:provider-contract`
- Optional tokens — None declared
- Contract evidence — [core-render-surface-smoke.mjs](../../../../tests/core-domains/core-render-surface-smoke.mjs)

Public entry   `nexusengine/domains/render/surface`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-surface-kit`](kits/render-surface-kit/index.js) | `createRenderSurfaceKit` from `nexusengine/domains/render/surface/render-surface` | `n:render`, `render:device-contract`, `render:provider-contract` |
| [`surface-format-kit`](kits/surface-format-kit/index.js) | `createSurfaceFormatKit` from `nexusengine/domains/render/surface/format` | `n:render:surface`, `render:device-contract`, `render:surface` |
| [`window-surface-kit`](kits/window-surface-kit/index.js) | `createWindowSurfaceKit` from `nexusengine/domains/render/surface/window` | `n:render:surface`, `render:device-contract`, `render:surface` |
| [`offscreen-surface-kit`](kits/offscreen-surface-kit/index.js) | `createOffscreenSurfaceKit` from `nexusengine/domains/render/surface/offscreen` | `n:render:surface`, `render:device-contract`, `render:surface` |
| [`swapchain-surface-kit`](kits/swapchain-surface-kit/index.js) | `createSwapchainSurfaceKit` from `nexusengine/domains/render/surface/swapchain` | `n:render:surface`, `render:device-lifecycle`, `render:surface`, `render:surface-format` |
| [`viewport-kit`](kits/viewport-kit/index.js) | `createViewportKit` from `nexusengine/domains/render/surface/viewport` | `n:render:surface`, `render:device-contract`, `render:surface` |
| [`scissor-kit`](kits/scissor-kit/index.js) | `createScissorKit` from `nexusengine/domains/render/surface/scissor` | `n:render:surface`, `render:device-contract`, `render:surface` |
| [`resize-kit`](kits/resize-kit/index.js) | `createResizeKit` from `nexusengine/domains/render/surface/resize` | `n:render:surface`, `render:device-contract`, `render:surface` |
| [`fullscreen-kit`](kits/fullscreen-kit/index.js) | `createFullscreenKit` from `nexusengine/domains/render/surface/fullscreen` | `n:render:surface`, `render:device-contract`, `render:surface` |

If installation reports `n:render` missing, check the provider in [`n:render`](../README.md) before changing the consumer.

For a Sequence, inspect `renderSurfaces.define` from `render-surface-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — DOM elements or native window handles, GPU swapchains or backend resources, Presentation graph ownership, frame encoding, submission, or presentation, provider execution or platform transitions.
<!-- End generated domain guide. -->
