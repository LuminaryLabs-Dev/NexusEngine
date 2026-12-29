<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Multiplayer Authority · `n:network:multiplayer:authority`

Own host and client roles plus state ownership declarations.

Parent   [`n:network:multiplayer`](../README.md)   ·   [Network exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:network:multiplayer:authority multiplayer-authority-kit` from the checkout root. Look for `createMultiplayerAuthorityKit` and its public entry.

- Required tokens — `n:network:multiplayer`
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](../../tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](../../tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](../../tests/multiplayer-replay.mjs)

Public entry   `nexusengine/domains/network/multiplayer/authority`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`multiplayer-authority-kit`](kits/multiplayer-authority-kit/index.js) | `createMultiplayerAuthorityKit` from `nexusengine/domains/network/multiplayer/authority` | `n:network:multiplayer` |

If installation reports `n:network:multiplayer` missing, check the provider in [`n:network:multiplayer`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — damage decisions, game rules, transport election.
<!-- End generated domain guide. -->
