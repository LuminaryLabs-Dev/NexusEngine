<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Multiplayer Session · `n:network:multiplayer:session`

Own match identity, peer readiness, and connection phases.

Parent   [`n:network:multiplayer`](../README.md)   ·   [Network exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:network:multiplayer:session multiplayer-session-kit` from the checkout root. Look for `createMultiplayerSessionKit` and its public entry.

- Required tokens — `n:network:multiplayer`
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](../../tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](../../tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](../../tests/multiplayer-replay.mjs)

Public entry   `nexusengine/domains/network/multiplayer/session`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`multiplayer-session-kit`](kits/multiplayer-session-kit/index.js) | `createMultiplayerSessionKit` from `nexusengine/domains/network/multiplayer/session` | `n:network:multiplayer` |

If installation reports `n:network:multiplayer` missing, check the provider in [`n:network:multiplayer`](../README.md) before changing the consumer.

For a Sequence, inspect `multiplayerSession.createSessionRecord` from `multiplayer-session-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game rounds, matchmaking, transport handles.
<!-- End generated domain guide. -->
