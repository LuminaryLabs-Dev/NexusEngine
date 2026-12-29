<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Feature · `n:world:feature`

Own semantic world feature definitions, registries, lifecycle, queries, and composition.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:feature world-feature-kit` from the checkout root. Look for `createWorldFeatureDomain` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [world-feature-catalog-smoke.mjs](../../../../tests/core-domains/world-feature-catalog-smoke.mjs), [world-feature-domain-smoke.mjs](../../../../tests/core-domains/world-feature-domain-smoke.mjs)

Public entry   `nexusengine/domains/world/feature`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`world-feature-kit`](world-feature-domain.js) | `createWorldFeatureDomain` from `nexusengine/domains/world/feature` | `n:world` |
| [`semantic-world-feature-kit`](kits/semantic-feature-kit/index.js) | `createSemanticWorldFeatureKit` from `nexusengine/domains/world/feature/semantic` | `n:world:feature` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `worldFeature.getFeature` from `world-feature-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored maps, game objectives, renderer geometry.

| Domain | Responsibility |
| --- | --- |
| [`n:world:feature:landform`](landform-feature-domain/README.md) | Own semantic elevation and landform feature descriptors. |
| [`n:world:feature:hydrology`](hydrology-feature-domain/README.md) | Own semantic watershed, water path, water body, and wetland feature descriptors. |
| [`n:world:feature:ecology`](ecology-feature-domain/README.md) | Own semantic biome, habitat, vegetation-region, and ecotone feature descriptors. |
| [`n:world:feature:settlement`](settlement-feature-domain/README.md) | Own semantic settlement, route, structure, and infrastructure feature descriptors. |
| [`n:world:feature:atmosphere`](atmosphere-feature-domain/README.md) | Own semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors. |
<!-- End generated domain guide. -->
