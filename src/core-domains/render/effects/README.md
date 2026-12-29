<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Effects · `n:render:effects`

Prepare effect samples and graph passes.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:effects particle-render-kit` from the checkout root. Look for `createParticleRenderKit` and its public entry.

- Required tokens — `n:render`, `render:render-graph`, `render:terrain-geometry`
- Optional tokens — None declared
- Contract evidence — [core-render-motion.mjs](../../../../tests/core-domains/core-render-motion.mjs)

Public entry   `nexusengine/domains/render/effects`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`particle-render-kit`](kits/particle-render-kit/index.js) | `createParticleRenderKit` from `nexusengine/domains/render/effects/particle-render` | None declared |
| [`trail-render-kit`](kits/trail-render-kit/index.js) | `createTrailRenderKit` from `nexusengine/domains/render/effects/trail-render` | None declared |
| [`decal-render-kit`](kits/decal-render-kit/index.js) | `createDecalRenderKit` from `nexusengine/domains/render/effects/decal-render` | None declared |
| [`billboard-render-kit`](kits/billboard-render-kit/index.js) | `createBillboardRenderKit` from `nexusengine/domains/render/effects/billboard-render` | None declared |
| [`foliage-render-kit`](kits/foliage-render-kit/index.js) | `createFoliageRenderKit` from `nexusengine/domains/render/effects/foliage-render` | None declared |
| [`volumetric-render-kit`](kits/volumetric-render-kit/index.js) | `createVolumetricRenderKit` from `nexusengine/domains/render/effects/volumetric-render` | None declared |
| [`fog-render-kit`](kits/fog-render-kit/index.js) | `createFogRenderKit` from `nexusengine/domains/render/effects/fog-render` | None declared |
| [`cloud-render-kit`](kits/cloud-render-kit/index.js) | `createCloudRenderKit` from `nexusengine/domains/render/effects/cloud-render` | None declared |
| [`water-render-kit`](kits/water-render-kit/index.js) | `createWaterRenderKit` from `nexusengine/domains/render/effects/water-render` | None declared |
| [`terrain-render-kit`](kits/terrain-render-kit/index.js) | `createTerrainRenderKit` from `nexusengine/domains/render/effects/terrain-render` | None declared |

For a Sequence, inspect `particles.appearance` from `particle-render-kit`. Match its ports before binding a step.

- Inputs — `particle (object)`, `tickSeconds (number)`
- Optional inputs — None declared
- Outputs — `style (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — world simulation or GPU lifetime.
<!-- End generated domain guide. -->
