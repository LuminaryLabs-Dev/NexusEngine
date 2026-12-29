<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Object Placement · `n:object:placement`

Own deterministic placement transforms, grounding, alignment, fit, and validation receipts.

[Object exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:object:placement object-placement-kit` from the checkout root. Look for `createObjectPlacementKit` and its public entry.

- Required tokens — `object:descriptor-contract`
- Optional tokens — None declared
- Contract evidence — [placement-roundtrip.mjs](tests/placement-roundtrip.mjs), [placement-smoke.mjs](tests/placement-smoke.mjs)

Public entry   `nexusengine/domains/object/placement`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`object-placement-kit`](kits/object-placement-kit/index.js) | `createObjectPlacementKit` from `nexusengine/domains/object/placement` | `object:descriptor-contract` |

If installation reports `object:descriptor-contract` missing, check the provider in [`n:object`](../README.md) before changing the consumer.

For a Sequence, inspect `objectPlacement.align` from `object-placement-kit`. Match its ports before binding a step.

- Inputs — `input (data)`, `target (data)`
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — object identity, physics simulation, rendering, terrain generation.
<!-- End generated domain guide. -->
