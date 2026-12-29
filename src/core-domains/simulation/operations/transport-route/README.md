<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Transport Route · `n:simulation:operations:transport-route`

Own deterministic transport stops, carriers, capacity, travel, and arrival receipts.

Parent   [`n:simulation:operations`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:operations:transport-route transport-route-kit` from the checkout root. Look for `createTransportRouteKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../../tests/restored-economy-operations.mjs)

Public entry   `nexusengine/domains/simulation/operations/transport-route`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`transport-route-kit`](kits/transport-route-kit/index.js) | `createTransportRouteKit` from `nexusengine/domains/simulation/operations/transport-route` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `transportRoutes.advance` from `transport-route-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — navigation pathfinding, request fulfillment, vehicle physics.
<!-- End generated domain guide. -->
