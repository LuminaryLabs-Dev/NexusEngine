<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Transfer Zone · `n:interaction:transfer-zone`

Own portable transfer-zone acceptance, dwell, capacity, occupancy, and completion state.

[Interaction exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:transfer-zone transfer-zone-kit` from the checkout root. Look for `createTransferZoneKit` and its public entry.

- Required tokens — `n:interaction`
- Optional tokens — None declared
- Contract evidence — [restored-interaction-behaviors.mjs](../tests/restored-interaction-behaviors.mjs)

Public entry   `nexusengine/domains/interaction/transfer-zone`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`transfer-zone-kit`](kits/transfer-zone-kit/index.js) | `createTransferZoneKit` from `nexusengine/domains/interaction/transfer-zone` | `n:interaction` |

If installation reports `n:interaction` missing, check the provider in [`n:interaction`](../README.md) before changing the consumer.

For a Sequence, inspect `transferZones.advance` from `transfer-zone-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — cargo mutation, game extraction rules, renderer volumes.
<!-- End generated domain guide. -->
