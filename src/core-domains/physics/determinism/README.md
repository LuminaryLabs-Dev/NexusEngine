<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Determinism · `n:physics:determinism`

Record deterministic inputs, compare replay and restore participating owners.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:determinism deterministic-math-kit` from the checkout root. Look for `createDeterministicMathKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/determinism`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`deterministic-math-kit`](kits/deterministic-math-kit/index.js) | `createDeterministicMathKit` from `nexusengine/domains/physics/determinism/deterministic-math` | None declared |
| [`deterministic-order-kit`](kits/deterministic-order-kit/index.js) | `createDeterministicOrderKit` from `nexusengine/domains/physics/determinism/deterministic-order` | None declared |
| [`deterministic-seed-kit`](kits/deterministic-seed-kit/index.js) | `createDeterministicSeedKit` from `nexusengine/domains/physics/determinism/deterministic-seed` | None declared |
| [`physics-state-hash-kit`](kits/physics-state-hash-kit/index.js) | `createPhysicsStateHashKit` from `nexusengine/domains/physics/determinism/physics-state-hash` | None declared |
| [`physics-parity-kit`](kits/physics-parity-kit/index.js) | `createPhysicsParityKit` from `nexusengine/domains/physics/determinism/physics-parity` | None declared |
| [`physics-checkpoint-kit`](kits/physics-checkpoint-kit/index.js) | `createPhysicsCheckpointKit` from `nexusengine/domains/physics/determinism/physics-checkpoint` | None declared |
| [`physics-rollback-kit`](kits/physics-rollback-kit/index.js) | `createPhysicsRollbackKit` from `nexusengine/domains/physics/determinism/physics-rollback` | None declared |
| [`physics-replay-kit`](kits/physics-replay-kit/index.js) | `createPhysicsReplayKit` from `nexusengine/domains/physics/determinism/physics-replay` | None declared |

For a Sequence, inspect `physicsDeterministicMath.fixedTime` from `deterministic-math-kit`. Match its ports before binding a step.

- Inputs — `tick (data)`
- Optional inputs — `delta (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
