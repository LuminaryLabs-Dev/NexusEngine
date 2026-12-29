<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Realtime Runtime · `n:runtime:realtime`

Own event delivery, targeted subscriptions, resource and query surfaces, and deterministic tick ordering.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:realtime realtime-runtime-kit` from the checkout root. Look for `createRealtimeKit` and its public entry.

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [domain-service-kit-smoke.mjs](../../../../tests/domain-service-kit-smoke.mjs), [realtime-core-tick-contract-smoke.mjs](../../../../tests/realtime-core-tick-contract-smoke.mjs), [sequence-production.mjs](../../../../tests/sequence-production.mjs)

Public entry   `nexusengine/domains/runtime/realtime`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`realtime-runtime-kit`](kits/realtime-kit/index.js) | `createRealtimeKit` from `nexusengine/domains/runtime/realtime` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../README.md) before changing the consumer.

For a Sequence, inspect `realtime.emit` from `realtime-runtime-kit`. Match its ports before binding a step.

- Inputs — `type (string)`, `payload (object)`
- Optional inputs — None declared
- Outputs — None declared

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — gameplay systems, rendering, wall-clock policy.
<!-- End generated domain guide. -->
