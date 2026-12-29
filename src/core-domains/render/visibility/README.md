<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Visibility · `n:render:visibility`

Determine multi-view visibility and detail.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:visibility render-visibility-query-kit` from the checkout root. Look for `createRenderVisibilityQueryKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-motion.mjs](../../../../tests/core-domains/core-render-motion.mjs)

Public entry   `nexusengine/domains/render/visibility`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-visibility-query-kit`](kits/render-visibility-query-kit/index.js) | `createRenderVisibilityQueryKit` from `nexusengine/domains/render/visibility/render-visibility-query` | None declared |
| [`frustum-culling-kit`](kits/frustum-culling-kit/index.js) | `createFrustumCullingKit` from `nexusengine/domains/render/visibility/frustum-culling` | None declared |
| [`occlusion-culling-kit`](kits/occlusion-culling-kit/index.js) | `createOcclusionCullingKit` from `nexusengine/domains/render/visibility/occlusion-culling` | None declared |
| [`portal-culling-kit`](kits/portal-culling-kit/index.js) | `createPortalCullingKit` from `nexusengine/domains/render/visibility/portal-culling` | None declared |
| [`distance-culling-kit`](kits/distance-culling-kit/index.js) | `createDistanceCullingKit` from `nexusengine/domains/render/visibility/distance-culling` | None declared |
| [`layer-culling-kit`](kits/layer-culling-kit/index.js) | `createLayerCullingKit` from `nexusengine/domains/render/visibility/layer-culling` | None declared |
| [`lod-selection-kit`](kits/lod-selection-kit/index.js) | `createLodSelectionKit` from `nexusengine/domains/render/visibility/lod-selection` | None declared |
| [`impostor-selection-kit`](kits/impostor-selection-kit/index.js) | `createImpostorSelectionKit` from `nexusengine/domains/render/visibility/impostor-selection` | None declared |
| [`visibility-cache-kit`](kits/visibility-cache-kit/index.js) | `createVisibilityCacheKit` from `nexusengine/domains/render/visibility/visibility-cache` | None declared |

For a Sequence, inspect `renderVisibilityQuery.evaluate` from `render-visibility-query-kit`. Match its ports before binding a step.

- Inputs — `item (data)`, `views (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — physics line of sight or world state.
<!-- End generated domain guide. -->
