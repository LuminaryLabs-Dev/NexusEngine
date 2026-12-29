<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Scene · `n:render:scene`

Order scene instances and build draw batches.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:scene scene-render-state-kit` from the checkout root. Look for `createSceneRenderStateKit` and its public entry.

- Required tokens — `n:render`, `n:render:batch`, `render:light-binding`, `render:mesh-resource`
- Optional tokens — None declared
- Contract evidence — [core-surface-frame-scene.mjs](../../../../tests/core-domains/core-surface-frame-scene.mjs)

Public entry   `nexusengine/domains/render/scene`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`scene-render-state-kit`](kits/scene-render-state-kit/index.js) | `createSceneRenderStateKit` from `nexusengine/domains/render/scene/scene-render-state` | None declared |
| [`scene-instance-kit`](kits/scene-instance-kit/index.js) | `createSceneInstanceKit` from `nexusengine/domains/render/scene/scene-instance` | None declared |
| [`scene-layer-kit`](kits/scene-layer-kit/index.js) | `createSceneLayerKit` from `nexusengine/domains/render/scene/scene-layer` | None declared |
| [`scene-sort-kit`](kits/scene-sort-kit/index.js) | `createSceneSortKit` from `nexusengine/domains/render/scene/scene-sort` | None declared |
| [`scene-batch-kit`](kits/scene-batch-kit/index.js) | `createSceneBatchKit` from `nexusengine/domains/render/scene/scene-batch` | None declared |
| [`instance-batch-kit`](kits/instance-batch-kit/index.js) | `createInstanceBatchKit` from `nexusengine/domains/render/scene/instance-batch` | None declared |
| [`static-batch-kit`](kits/static-batch-kit/index.js) | `createStaticBatchKit` from `nexusengine/domains/render/scene/static-batch` | None declared |
| [`dynamic-batch-kit`](kits/dynamic-batch-kit/index.js) | `createDynamicBatchKit` from `nexusengine/domains/render/scene/dynamic-batch` | None declared |
| [`transparent-sort-kit`](kits/transparent-sort-kit/index.js) | `createTransparentSortKit` from `nexusengine/domains/render/scene/transparent-sort` | None declared |
| [`opaque-sort-kit`](kits/opaque-sort-kit/index.js) | `createOpaqueSortKit` from `nexusengine/domains/render/scene/opaque-sort` | None declared |
| [`render-order-kit`](kits/render-order-kit/index.js) | `createRenderOrderKit` from `nexusengine/domains/render/scene/render-order` | None declared |

For a Sequence, inspect `renderSceneRenderState.evaluate` from `scene-render-state-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `previous (data)`, `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — world state or shader compilation.
<!-- End generated domain guide. -->
