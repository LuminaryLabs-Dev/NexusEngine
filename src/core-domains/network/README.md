# Network Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:network`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/network`

## Try it

Align an event from another peer with the local simulation clock.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/multiplayer-replay.mjs).

```bash
node src/core-domains/network/tests/multiplayer-replay.mjs
```

Replay the same two timing samples at 60 Hz with smoothing 0.25. Convert remote tick 20. Then enqueue a realtime message followed by a control message and drain the inbound queue.

**Expected result**   Both timing runs produce identical records. Remote tick 20 maps to local tick 21. The queue drains in order 0, 1 and reserves 2 for the next arrival. This uses local samples only.

**If it fails**   If ticks drift, compare the sample order, tick rate and millisecond timestamps. Keep arrival order separate from the sender's simulation tick.

Continue to [`n:network:multiplayer:tick-sync`](multiplayer/tick-sync/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own portable transport, session, authority, synchronization, and replication contracts.

## Owns

- authority contracts
- replication envelopes
- session descriptors
- tick synchronization
- transport contracts

## Does Not Own

- matchmaking service
- platform authentication
- socket implementation
- vendor SDK

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:network:transport`](transport/README.md) | Own provider-neutral transport capabilities and portable message channels. |
| [`n:network:multiplayer`](multiplayer/README.md) | Own the portable multiplayer protocol boundary and deterministic inbound queue contract. |
| [`n:network:multiplayer:session`](multiplayer/session/README.md) | Own match identity, peer readiness, and connection phases. |
| [`n:network:multiplayer:authority`](multiplayer/authority/README.md) | Own host and client roles plus state ownership declarations. |
| [`n:network:multiplayer:tick-sync`](multiplayer/tick-sync/README.md) | Own deterministic RTT, clock-offset, drift, and remote-tick mapping records. |
| [`n:network:multiplayer:replication`](multiplayer/replication/README.md) | Own sequence numbers, acknowledgements, input frames, and snapshot envelopes. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `network-contract-kit` | `nexusengine/domains/network/contracts` | Describe portable network messages and synchronization without implementing transport. |
| `network-transport-contract-kit` | `nexusengine/domains/network/transport` | Validate provider-neutral transport capabilities and portable channel messages. |
| `multiplayer-contract-kit` | `nexusengine/domains/network/multiplayer` | Own the protocol version and deterministic inbound queue contract. |
| `multiplayer-session-kit` | `nexusengine/domains/network/multiplayer/session` | Manage portable session phases, peer readiness, and disconnect state. |
| `multiplayer-authority-kit` | `nexusengine/domains/network/multiplayer/authority` | Enforce one authoritative host and portable state ownership declarations. |
| `multiplayer-tick-sync-kit` | `nexusengine/domains/network/multiplayer/tick-sync` | Map explicit remote timing samples onto deterministic local ticks. |
| `multiplayer-replication-kit` | `nexusengine/domains/network/multiplayer/replication` | Create sequence-numbered input and snapshot envelopes and reject stale packets. |

## Lifecycle

- Duplicate install: Return the installed Network API without duplicate state or systems.
- Snapshot: Serialize Network state and descriptors.
- Reset: Restore the configured Network baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [multiplayer-composition.mjs](tests/multiplayer-composition.mjs), [multiplayer-contracts.mjs](tests/multiplayer-contracts.mjs), [multiplayer-replay.mjs](tests/multiplayer-replay.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`network-contract-kit`](kits/network-kit/index.js) | `createNetworkKit` from `nexusengine/domains/network/contracts` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
