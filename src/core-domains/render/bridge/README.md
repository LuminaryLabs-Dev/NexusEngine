<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Bridge · `n:render:bridge`

Own published world and view projections.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:bridge presentation-render-bridge-kit` from the checkout root. Look for `createPresentationRenderBridgeKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-flight.mjs](../../../../tests/core-domains/core-render-flight.mjs)

Public entry   `nexusengine/domains/render/bridge`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`presentation-render-bridge-kit`](kits/presentation-render-bridge-kit/index.js) | `createPresentationRenderBridgeKit` from `nexusengine/domains/render/bridge/presentation-render-bridge` | None declared |
| [`object-render-bridge-kit`](kits/object-render-bridge-kit/index.js) | `createObjectRenderBridgeKit` from `nexusengine/domains/render/bridge/object-render-bridge` | None declared |
| [`world-render-bridge-kit`](kits/world-render-bridge-kit/index.js) | `createWorldRenderBridgeKit` from `nexusengine/domains/render/bridge/world-render-bridge` | None declared |
| [`asset-render-bridge-kit`](kits/asset-render-bridge-kit/index.js) | `createAssetRenderBridgeKit` from `nexusengine/domains/render/bridge/asset-render-bridge` | None declared |
| [`camera-render-bridge-kit`](kits/camera-render-bridge-kit/index.js) | `createCameraRenderBridgeKit` from `nexusengine/domains/render/bridge/camera-render-bridge` | None declared |
| [`animation-render-bridge-kit`](kits/animation-render-bridge-kit/index.js) | `createAnimationRenderBridgeKit` from `nexusengine/domains/render/bridge/animation-render-bridge` | None declared |
| [`lighting-render-bridge-kit`](kits/lighting-render-bridge-kit/index.js) | `createLightingRenderBridgeKit` from `nexusengine/domains/render/bridge/lighting-render-bridge` | None declared |
| [`sky-render-bridge-kit`](kits/sky-render-bridge-kit/index.js) | `createSkyRenderBridgeKit` from `nexusengine/domains/render/bridge/sky-render-bridge` | None declared |
| [`terrain-render-bridge-kit`](kits/terrain-render-bridge-kit/index.js) | `createTerrainRenderBridgeKit` from `nexusengine/domains/render/bridge/terrain-render-bridge` | None declared |
| [`water-render-bridge-kit`](kits/water-render-bridge-kit/index.js) | `createWaterRenderBridgeKit` from `nexusengine/domains/render/bridge/water-render-bridge` | None declared |

For a Sequence, inspect `renderPresentationRenderBridge.evaluate` from `presentation-render-bridge-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — `previous (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world state, native handles.
<!-- End generated domain guide. -->
