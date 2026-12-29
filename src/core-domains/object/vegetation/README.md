<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Object Vegetation · `n:object:vegetation`

Own rooted plant species, instances, lifecycle, and deterministic variation.

[Object exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:object:vegetation object-vegetation-kit` from the checkout root. Look for `createVegetationKit` and its public entry.

- Required tokens — `n:object`
- Optional tokens — None declared
- Contract evidence — [core-object-vegetation-domain-smoke.mjs](../../../../tests/core-domains/core-object-vegetation-domain-smoke.mjs), [core-object-vegetation-natural-growth-smoke.mjs](../../../../tests/core-domains/core-object-vegetation-natural-growth-smoke.mjs)

Public entry   `nexusengine/domains/object/vegetation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-vegetation-kit`](kits/object-vegetation-kit/index.js) | `createVegetationKit` from `nexusengine/domains/object/vegetation` | `n:object` |
| [`object-vegetation-bridge-kit`](adapters/vegetation-object-bridge-kit/index.js) | `createVegetationObjectBridgeKit` from `nexusengine/domains/object/adapters/vegetation-object` | `n:object`, `n:object:vegetation` |

If installation reports `n:object` missing, check the provider in [`n:object`](../README.md) before changing the consumer.

For a Sequence, inspect `vegetation.createInstanceDescriptor` from `object-vegetation-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — geometry generation, rendering, terrain sampling, world placement.

| Domain | Responsibility |
| --- | --- |
| [`n:object:vegetation:tree`](tree-domain/README.md) | Own deterministic tree structure, canopy, growth, and fidelity descriptors. |
| [`n:object:vegetation:foliage`](foliage-domain/README.md) | Own deterministic foliage structure and descriptors. |
| [`n:object:vegetation:ecology`](ecology-domain/README.md) | Own deterministic vegetation suitability scoring and species selection. |
<!-- End generated domain guide. -->
