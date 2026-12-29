<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Atmosphere Feature · `n:world:feature:atmosphere`

Own semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors.

Parent   [`n:world:feature`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:feature:atmosphere atmosphere-feature-kit` from the checkout root. Look for `createAtmosphereFeatureDomain` and its public entry.

- Required tokens — `n:world:feature`
- Optional tokens — None declared
- Contract evidence — [world-feature-catalog-smoke.mjs](../../../../../tests/core-domains/world-feature-catalog-smoke.mjs), [world-feature-domain-smoke.mjs](../../../../../tests/core-domains/world-feature-domain-smoke.mjs)

Public entry   `nexusengine/domains/world/feature/atmosphere`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`atmosphere-feature-kit`](index.js) | `createAtmosphereFeatureDomain` from `nexusengine/domains/world/feature/atmosphere` | `n:world:feature` |

If installation reports `n:world:feature` missing, check the provider in [`n:world:feature`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — authored effects, sky rendering, weather state.
<!-- End generated domain guide. -->
