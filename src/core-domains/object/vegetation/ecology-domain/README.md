<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Object Vegetation Ecology · `n:object:vegetation:ecology`

Own deterministic vegetation suitability scoring and species selection.

Parent   [`n:object:vegetation`](../README.md)   ·   [Object exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:object:vegetation:ecology object-vegetation-ecology-kit` from the checkout root. Look for `createVegetationEcologyKit` and its public entry.

- Required tokens — `n:object:vegetation`
- Optional tokens — None declared
- Contract evidence — [core-object-vegetation-domain-smoke.mjs](../../../../../tests/core-domains/core-object-vegetation-domain-smoke.mjs)

Public entry   `nexusengine/domains/object/vegetation/ecology`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-vegetation-ecology-kit`](index.js) | `createVegetationEcologyKit` from `nexusengine/domains/object/vegetation/ecology` | `n:object:vegetation` |

If installation reports `n:object:vegetation` missing, check the provider in [`n:object:vegetation`](../README.md) before changing the consumer.

For a Sequence, inspect `vegetationEcology.score` from `object-vegetation-ecology-kit`. Match its ports before binding a step.

- Inputs — `speciesInput (data)`
- Optional inputs — `environmentInput (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — spawn budgets, terrain sampling, world cells.
<!-- End generated domain guide. -->
