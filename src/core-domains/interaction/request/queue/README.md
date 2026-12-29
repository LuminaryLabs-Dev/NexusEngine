<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Request Queue · `n:interaction:request:queue`

Own queued request patience, fulfillment, expiry, and effect descriptors.

Parent   [`n:interaction:request`](../README.md)   ·   [Interaction exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:request:queue request-queue-kit` from the checkout root. Look for `createRequestQueueKit` and its public entry.

- Required tokens — `n:interaction`
- Optional tokens — None declared
- Contract evidence — [restored-interaction-behaviors.mjs](../../tests/restored-interaction-behaviors.mjs)

Public entry   `nexusengine/domains/interaction/request/queue`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`request-queue-kit`](kits/request-queue-kit/index.js) | `createRequestQueueKit` from `nexusengine/domains/interaction/request/queue` | `n:interaction` |
| [`occupant-request-adapter-kit`](../../adapters/occupant-request-adapter-kit/index.js) | `createOccupantRequestAdapterKit` from `nexusengine/domains/interaction/adapters/occupant-request` | `interaction:request-queue`, `operations:occupant-flow` |
| [`transport-request-adapter-kit`](../../adapters/transport-request-adapter-kit/index.js) | `createTransportRequestAdapterKit` from `nexusengine/domains/interaction/adapters/transport-request` | `interaction:request-queue`, `operations:transport-route` |
| [`request-economy-adapter-kit`](../../adapters/request-economy-adapter-kit/index.js) | `createRequestEconomyAdapterKit` from `nexusengine/domains/interaction/adapters/request-economy` | `economy:transaction`, `interaction:request-queue` |

If installation reports `n:interaction` missing, check the provider in [`n:interaction`](../../README.md) before changing the consumer.

For a Sequence, inspect `requestQueue.add` from `request-queue-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — economy mutation, engine ticks, occupant mutation, transport mutation.
<!-- End generated domain guide. -->
