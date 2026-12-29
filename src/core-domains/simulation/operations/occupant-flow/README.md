<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Occupant Flow · `n:simulation:operations:occupant-flow`

Own deterministic occupant spawning, patience, service, and abandonment state.

Parent   [`n:simulation:operations`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:operations:occupant-flow occupant-flow-kit` from the checkout root. Look for `createOccupantFlowKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../../tests/restored-economy-operations.mjs)

Public entry   `nexusengine/domains/simulation/operations/occupant-flow`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`occupant-flow-kit`](kits/occupant-flow-kit/index.js) | `createOccupantFlowKit` from `nexusengine/domains/simulation/operations/occupant-flow` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `occupantFlow.advance` from `occupant-flow-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — economy rewards, navigation, request creation.
<!-- End generated domain guide. -->
