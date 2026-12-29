# Runtime Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:runtime`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/runtime`

## Try it

Start a simulation clock before choosing a renderer or input device.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../examples/guide/basic-engine.mjs).

```bash
node examples/guide/basic-engine.mjs
```

Create the engine with an empty list of additional Kits. Save `engine.clock.frame`, call `engine.tick(1 / 60)` and compare the next frame number.

**Expected result**   The frame advances by exactly one and the example prints `guide basic engine example ok`. The duration is measured in seconds.

**If it fails**   If a frame advances twice in an application, inspect which loop owns the tick. A second caller can advance time again while processing the same display frame.

Continue to [`n:runtime:realtime`](realtime/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own deterministic engine lifecycle, ticks, state mutation contracts, and runtime service installation.

## Owns

- deterministic ticks
- runtime lifecycle
- runtime service installation
- state mutation ordering

## Does Not Own

- authored content
- game rules
- platform process lifecycle
- renderer lifecycle

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:runtime:realtime`](realtime/README.md) | Own event delivery, targeted subscriptions, resource and query surfaces, and deterministic tick ordering. |
| [`n:runtime:data`](data/README.md) | Own schemas, snapshots, selectors, migrations, deterministic random streams, and portable data envelopes. |
| [`n:runtime:transaction`](transaction/README.md) | Own portable repeat-safe operation and transaction receipts. |
| [`n:runtime:persistence`](persistence/README.md) | Own save/load targets, save slots, recovery records, and adapter contracts. |
| [`n:runtime:sequence`](sequence/README.md) | Coordinate optional typed operations, nested flow and reproducible execution. |
| [`n:runtime:startup`](startup/README.md) | Own launch truth, preparation facts, continuation choice, structured failure, and readiness receipts. |
| [`n:runtime:schedule`](schedule/README.md) | Own deterministic elapsed-time schedules and occurrence records. |
| [`n:runtime:data:observation`](data/observation/README.md) | Own bounded portable committed observation history and provenance. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `runtime-lifecycle-kit` | `nexusengine/domains/runtime/lifecycle` | Own deterministic runtime lifecycle and Kit installation receipts. |
| `realtime-runtime-kit` | `nexusengine/domains/runtime/realtime` | Deliver events and provide realtime surfaces, frame context and phase execution. |
| `runtime-data-kit` | `nexusengine/domains/runtime/data` | Provide deterministic schemas, snapshots, selectors, migrations, and data envelopes. |
| `transaction-ledger-kit` | `nexusengine/domains/runtime/transaction` | Record repeat-safe operation keys and immutable transaction receipts. |
| `persistence-contract-kit` | `nexusengine/domains/runtime/persistence` | Describe save/load targets, slots, recovery records, and persistence adapter contracts. |
| `runtime-sequence-kit` | `nexusengine/domains/runtime/sequence` | Lint and execute typed compositions with optional recording and verified replay. |
| `runtime-startup-kit` | `nexusengine/domains/runtime/startup` | Coordinate deterministic startup preparation and readiness receipts. |
| `schedule-kit` | `nexusengine/domains/runtime/schedule` | Advance deterministic repeatable and one-shot elapsed-time schedules without losing residual time. |
| `observation-history-kit` | `nexusengine/domains/runtime/data/observation` | Retain bounded committed portable observations with deterministic identity and replay checks. |

## Lifecycle

- Duplicate install: Return the installed Runtime API without duplicate state or systems.
- Snapshot: Serialize Runtime state and descriptors.
- Reset: Restore the configured Runtime baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [domain-service-kit-smoke.mjs](../../../tests/domain-service-kit-smoke.mjs), [realtime-core-tick-contract-smoke.mjs](../../../tests/realtime-core-tick-contract-smoke.mjs), [sequence-production.mjs](../../../tests/sequence-production.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`runtime-lifecycle-kit`](kits/runtime-lifecycle-kit/index.js) | `createRuntimeLifecycleKit` from `nexusengine/domains/runtime/lifecycle` | None declared |

For a Sequence, inspect `runtime.getStatus` from `runtime-lifecycle-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
