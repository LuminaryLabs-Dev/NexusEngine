<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Lighting · `n:render:lighting`

Evaluate material lighting, light sets and shadow visibility.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:lighting light-baking-kit` from the checkout root. Look for `createLightBakingKit` and its public entry.

- Required tokens — `n:render`, `render:material-parameter`
- Optional tokens — None declared
- Contract evidence — [core-render-execution.mjs](../../../../tests/core-domains/core-render-execution.mjs)

Public entry   `nexusengine/domains/render/lighting`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`light-baking-kit`](kits/light-baking-kit/index.js) | `createLightBakingKit` from `nexusengine/domains/render/lighting/light-baking` | None declared |
| [`irradiance-probe-kit`](kits/irradiance-probe-kit/index.js) | `createIrradianceProbeKit` from `nexusengine/domains/render/lighting/irradiance-probe` | None declared |
| [`light-blending-kit`](kits/light-blending-kit/index.js) | `createLightBlendingKit` from `nexusengine/domains/render/lighting/light-blending` | None declared |
| [`light-binding-kit`](kits/light-binding-kit/index.js) | `createLightBindingKit` from `nexusengine/domains/render/lighting/light-binding` | None declared |
| [`directional-light-kit`](kits/directional-light-kit/index.js) | `createDirectionalLightKit` from `nexusengine/domains/render/lighting/directional-light` | None declared |
| [`point-light-kit`](kits/point-light-kit/index.js) | `createPointLightKit` from `nexusengine/domains/render/lighting/point-light` | None declared |
| [`spot-light-kit`](kits/spot-light-kit/index.js) | `createSpotLightKit` from `nexusengine/domains/render/lighting/spot-light` | None declared |
| [`area-light-kit`](kits/area-light-kit/index.js) | `createAreaLightKit` from `nexusengine/domains/render/lighting/area-light` | None declared |
| [`ambient-light-kit`](kits/ambient-light-kit/index.js) | `createAmbientLightKit` from `nexusengine/domains/render/lighting/ambient-light` | None declared |
| [`light-cluster-kit`](kits/light-cluster-kit/index.js) | `createLightClusterKit` from `nexusengine/domains/render/lighting/light-cluster` | None declared |
| [`shadow-caster-kit`](kits/shadow-caster-kit/index.js) | `createShadowCasterKit` from `nexusengine/domains/render/lighting/shadow-caster` | None declared |
| [`shadow-map-kit`](kits/shadow-map-kit/index.js) | `createShadowMapKit` from `nexusengine/domains/render/lighting/shadow-map` | None declared |
| [`cascaded-shadow-kit`](kits/cascaded-shadow-kit/index.js) | `createCascadedShadowKit` from `nexusengine/domains/render/lighting/cascaded-shadow` | None declared |
| [`contact-shadow-kit`](kits/contact-shadow-kit/index.js) | `createContactShadowKit` from `nexusengine/domains/render/lighting/contact-shadow` | None declared |
| [`light-culling-kit`](kits/light-culling-kit/index.js) | `createLightCullingKit` from `nexusengine/domains/render/lighting/light-culling` | None declared |

For a Sequence, inspect `lighting.bake` from `light-baking-kit`. Match its ports before binding a step.

- Inputs — `request (object)`
- Optional inputs — None declared
- Outputs — `samples (array)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authoring light descriptors and GPU ownership.
<!-- End generated domain guide. -->
