<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Multiplayer Tick Sync · `n:network:multiplayer:tick-sync`

Own deterministic RTT, clock-offset, drift, and remote-tick mapping records.

Parent   [`n:network:multiplayer`](../README.md)   ·   [Network exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:network:multiplayer:tick-sync multiplayer-tick-sync-kit` from the checkout root. Look for `createMultiplayerTickSyncKit` and its public entry.

- Required tokens — `n:network:multiplayer`
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](../../tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](../../tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](../../tests/multiplayer-replay.mjs)

Public entry   `nexusengine/domains/network/multiplayer/tick-sync`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`multiplayer-tick-sync-kit`](kits/multiplayer-tick-sync-kit/index.js) | `createMultiplayerTickSyncKit` from `nexusengine/domains/network/multiplayer/tick-sync` | `n:network:multiplayer` |

If installation reports `n:network:multiplayer` missing, check the provider in [`n:network:multiplayer`](../README.md) before changing the consumer.

For a Sequence, inspect `multiplayerTickSync.createTickSyncRecord` from `multiplayer-tick-sync-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — engine tick creation, render scheduling, wall-clock reads.
<!-- End generated domain guide. -->
