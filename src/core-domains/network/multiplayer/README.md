# Multiplayer Domain

`n:network:multiplayer` defines portable multiplayer truth without owning a transport SDK or game rules.

Incoming provider callbacks must enqueue portable messages. The next deterministic engine tick drains that queue, validates sequences, advances the prepared sequence or application callbacks, and only then emits outgoing commands.

## Boundaries

- `session` owns connection phases and peer readiness, not game rounds.
- `authority` owns host/client roles and state ownership, not damage or winners.
- `tick-sync` maps explicit timing samples to ticks and never reads a wall clock.
- `replication` owns input/snapshot envelopes, acknowledgements, and stale-packet rejection, not state decisions.
- `transport` is the provider contract. PeerJS, WebSocket, WebTransport, and service-hosted implementations live outside Core.

All state is JSON-portable and supports deterministic snapshot, reset, and replay through its atomic Domain Kit.

## Authoritative input

Use `acceptInputEnvelope(record, envelope, { peerId, minTick, maxTick, contiguous: true })`
on the host for a reliable ordered channel. Bind `peerId` to the connection and
derive both inclusive tick limits from the host clock. Contiguous streams start
at sequence zero. A rejected packet increments the rejection count and does
not advance the acknowledgement. Omit the policy for a channel that permits
sequence gaps. Give a rejoining client a fresh identity and replication record.

The [HTTP host](../../../../kits/network/http/server.mjs) and
[browser client](../../../../kits/network/http/client.js) share this policy.
Use `createMultiplayerHost({ sequence, inputs })` to advance a prepared
sequence with host-owned `state`, `commands` and `dt`. A sequence returns
`state` for the next frame. Applications with their own simulation can
supply `applyInput` and optional `join`, `leave` and `tick` callbacks instead.
Call `close()` on the host and each client when the session ends.

<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
## Network Multiplayer · `n:network:multiplayer`

Own the portable multiplayer protocol boundary and deterministic inbound queue contract.

[Network exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:network:multiplayer multiplayer-contract-kit` from the checkout root. Look for `createMultiplayerContractKit` and its public entry.

- Required tokens — `n:network`, `n:network:transport`
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](../tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](../tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](../tests/multiplayer-replay.mjs)

Public entry   `nexusengine/domains/network/multiplayer`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`multiplayer-contract-kit`](kits/multiplayer-contract-kit/index.js) | `createMultiplayerContractKit` from `nexusengine/domains/network/multiplayer` | `n:network`, `n:network:transport` |

If installation reports `n:network` missing, check the provider in [`n:network`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — game rules, provider callbacks, render interpolation.

| Domain | Responsibility |
| --- | --- |
| [`n:network:multiplayer:session`](session/README.md) | Own match identity, peer readiness, and connection phases. |
| [`n:network:multiplayer:authority`](authority/README.md) | Own host and client roles plus state ownership declarations. |
| [`n:network:multiplayer:tick-sync`](tick-sync/README.md) | Own deterministic RTT, clock-offset, drift, and remote-tick mapping records. |
| [`n:network:multiplayer:replication`](replication/README.md) | Own sequence numbers, acknowledgements, input frames, and snapshot envelopes. |
<!-- End generated domain guide. -->
