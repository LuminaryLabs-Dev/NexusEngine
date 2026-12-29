<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Settlement Feature · `n:world:feature:settlement`

Own semantic settlement, route, structure, and infrastructure feature descriptors.

Parent   [`n:world:feature`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:feature:settlement settlement-feature-kit` from the checkout root. Look for `createSettlementFeatureDomain` and its public entry.

- Required tokens — `n:world:feature`
- Optional tokens — None declared
- Contract evidence — [world-feature-catalog-smoke.mjs](../../../../../tests/core-domains/world-feature-catalog-smoke.mjs), [world-feature-domain-smoke.mjs](../../../../../tests/core-domains/world-feature-domain-smoke.mjs)

Public entry   `nexusengine/domains/world/feature/settlement`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`settlement-feature-kit`](index.js) | `createSettlementFeatureDomain` from `nexusengine/domains/world/feature/settlement` | `n:world:feature` |

If installation reports `n:world:feature` missing, check the provider in [`n:world:feature`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — authored settlements, city simulation, economy.
<!-- End generated domain guide. -->
