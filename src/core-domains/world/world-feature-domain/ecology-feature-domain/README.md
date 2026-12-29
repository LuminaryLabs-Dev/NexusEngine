<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Ecology Feature · `n:world:feature:ecology`

Own semantic biome, habitat, vegetation-region, and ecotone feature descriptors.

Parent   [`n:world:feature`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:feature:ecology ecology-feature-kit` from the checkout root. Look for `createEcologyFeatureDomain` and its public entry.

- Required tokens — `n:world:feature`
- Optional tokens — None declared
- Contract evidence — [world-feature-catalog-smoke.mjs](../../../../../tests/core-domains/world-feature-catalog-smoke.mjs), [world-feature-domain-smoke.mjs](../../../../../tests/core-domains/world-feature-domain-smoke.mjs)

Public entry   `nexusengine/domains/world/feature/ecology`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`ecology-feature-kit`](index.js) | `createEcologyFeatureDomain` from `nexusengine/domains/world/feature/ecology` | `n:world:feature` |

If installation reports `n:world:feature` missing, check the provider in [`n:world:feature`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — authored biome presets, species simulation, vegetation geometry.
<!-- End generated domain guide. -->
