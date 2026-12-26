# Runtime Domain

This file is generated from the Domain manifest. Do not edit it directly.

- Path: `n:runtime`
- Status: `stable-candidate`
- Registry SHA-256: `90f1972034e0f819b4f210e0a4b2848f95946e295311fbc79247677db211e9dc`
- Public entry: `nexusengine/domains/runtime`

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
| `n:runtime:realtime` | Own event delivery, targeted subscriptions, resource and query surfaces, and deterministic tick ordering. |
| `n:runtime:data` | Own schemas, snapshots, selectors, migrations, deterministic random streams, and portable data envelopes. |
| `n:runtime:transaction` | Own portable repeat-safe operation and transaction receipts. |
| `n:runtime:persistence` | Own save/load targets, save slots, recovery records, and adapter contracts. |
| `n:runtime:sequence` | Coordinate optional typed operations, nested flow and reproducible execution. |
| `n:runtime:startup` | Own launch truth, preparation facts, continuation choice, structured failure, and readiness receipts. |
| `n:runtime:schedule` | Own deterministic elapsed-time schedules and occurrence records. |
| `n:runtime:data:observation` | Own bounded portable committed observation history and provenance. |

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
