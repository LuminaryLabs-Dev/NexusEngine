<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Object Vegetation Tree · `n:object:vegetation:tree`

Own deterministic tree structure, canopy, growth, and fidelity descriptors.

Parent   [`n:object:vegetation`](../README.md)   ·   [Object exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:object:vegetation:tree object-tree-kit` from the checkout root. Look for `createTreeDomainKit` and its public entry.

- Required tokens — `n:object:vegetation`
- Optional tokens — None declared
- Contract evidence — [core-object-vegetation-natural-growth-smoke.mjs](../../../../../tests/core-domains/core-object-vegetation-natural-growth-smoke.mjs)

Public entry   `nexusengine/domains/object/vegetation/tree`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-tree-kit`](index.js) | `createTreeDomainKit` from `nexusengine/domains/object/vegetation/tree` | `n:object:vegetation` |

If installation reports `n:object:vegetation` missing, check the provider in [`n:object:vegetation`](../README.md) before changing the consumer.

For a Sequence, inspect `vegetationTree.createCanopyComposition` from `object-tree-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`, `defaults (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — rendering, terrain, world placement.
<!-- End generated domain guide. -->
