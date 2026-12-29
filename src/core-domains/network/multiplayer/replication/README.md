<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Multiplayer Replication · `n:network:multiplayer:replication`

Own sequence numbers, acknowledgements, input frames, and snapshot envelopes.

Parent   [`n:network:multiplayer`](../README.md)   ·   [Network exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:network:multiplayer:replication multiplayer-replication-kit` from the checkout root. Look for `createMultiplayerReplicationKit` and its public entry.

- Required tokens — `n:network:multiplayer`
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](../../tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](../../tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](../../tests/multiplayer-replay.mjs)

Public entry   `nexusengine/domains/network/multiplayer/replication`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`multiplayer-replication-kit`](kits/multiplayer-replication-kit/index.js) | `createMultiplayerReplicationKit` from `nexusengine/domains/network/multiplayer/replication` | `n:network:multiplayer` |

If installation reports `n:network:multiplayer` missing, check the provider in [`n:network:multiplayer`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — game-state decisions, presentation smoothing, transport delivery.
<!-- End generated domain guide. -->
