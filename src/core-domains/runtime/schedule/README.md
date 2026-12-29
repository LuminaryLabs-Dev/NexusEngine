<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Runtime Schedule · `n:runtime:schedule`

Own deterministic elapsed-time schedules and occurrence records.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:schedule schedule-kit` from the checkout root. Look for `createScheduleKit` and its public entry.

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../../simulation/tests/restored-economy-operations.mjs)

Public entry   `nexusengine/domains/runtime/schedule`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`schedule-kit`](kits/schedule-kit/index.js) | `createScheduleKit` from `nexusengine/domains/runtime/schedule` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../README.md) before changing the consumer.

For a Sequence, inspect `schedule.pendingTimers` from `schedule-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored story, facility output, wall-clock access.
<!-- End generated domain guide. -->
