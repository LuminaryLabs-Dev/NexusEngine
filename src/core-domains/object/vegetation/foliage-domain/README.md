<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Object Vegetation Foliage · `n:object:vegetation:foliage`

Own deterministic foliage structure and descriptors.

Parent   [`n:object:vegetation`](../README.md)   ·   [Object exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:object:vegetation:foliage object-foliage-kit` from the checkout root. Look for `createFoliageDomainKit` and its public entry.

- Required tokens — `n:object:vegetation`
- Optional tokens — None declared
- Contract evidence — [core-object-vegetation-domain-smoke.mjs](../../../../../tests/core-domains/core-object-vegetation-domain-smoke.mjs)

Public entry   `nexusengine/domains/object/vegetation/foliage`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-foliage-kit`](index.js) | `createFoliageDomainKit` from `nexusengine/domains/object/vegetation/foliage` | `n:object:vegetation` |

If installation reports `n:object:vegetation` missing, check the provider in [`n:object:vegetation`](../README.md) before changing the consumer.

For a Sequence, inspect `vegetationFoliage.createCardFamily` from `object-foliage-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — rendering, terrain, world placement.
<!-- End generated domain guide. -->
