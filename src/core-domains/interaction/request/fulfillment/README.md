<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Request Fulfillment · `n:interaction:request:fulfillment`

Own spatial request destination, deadline, completion, expiry, and reward state.

Parent   [`n:interaction:request`](../README.md)   ·   [Interaction exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:request:fulfillment request-fulfillment-kit` from the checkout root. Look for `createRequestFulfillmentKit` and its public entry.

- Required tokens — `n:interaction`
- Optional tokens — None declared
- Contract evidence — [restored-interaction-behaviors.mjs](../../tests/restored-interaction-behaviors.mjs)

Public entry   `nexusengine/domains/interaction/request/fulfillment`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`request-fulfillment-kit`](kits/request-fulfillment-kit/index.js) | `createRequestFulfillmentKit` from `nexusengine/domains/interaction/request/fulfillment` | `n:interaction` |

If installation reports `n:interaction` missing, check the provider in [`n:interaction`](../../README.md) before changing the consumer.

For a Sequence, inspect `requestFulfillment.advance` from `request-fulfillment-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — economy mutation, request queue policy, transport mutation.
<!-- End generated domain guide. -->
