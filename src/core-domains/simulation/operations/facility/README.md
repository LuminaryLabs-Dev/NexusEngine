<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Facility Operations · `n:simulation:operations:facility`

Own deterministic facility capacity, condition, status, cycles, and operation receipts.

Parent   [`n:simulation:operations`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:operations:facility facility-operations-kit` from the checkout root. Look for `createFacilityOperationsKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../../tests/restored-economy-operations.mjs)

Public entry   `nexusengine/domains/simulation/operations/facility`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`facility-operations-kit`](kits/facility-operations-kit/index.js) | `createFacilityOperationsKit` from `nexusengine/domains/simulation/operations/facility` | `n:simulation` |
| [`facility-economy-adapter-kit`](../../adapters/facility-economy-adapter-kit/index.js) | `createFacilityEconomyAdapterKit` from `nexusengine/domains/simulation/adapters/facility-economy` | `economy:transaction`, `operations:facility` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `facilityOperations.add` from `facility-operations-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored facility rules, economy mutation, lifecycle progression.
<!-- End generated domain guide. -->
