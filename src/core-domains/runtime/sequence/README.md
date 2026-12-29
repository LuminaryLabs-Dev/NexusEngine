<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Runtime Sequence · `n:runtime:sequence`

Coordinate optional typed operations, nested flow and reproducible execution.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:sequence runtime-sequence-kit` from the checkout root. Look for `createSequenceKit` and its public entry.

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [sequence-node-kit-deploy-smoke.mjs](../../../../tests/sequence-node-kit-deploy-smoke.mjs), [sequence-node-runtime-smoke.mjs](../../../../tests/sequence-node-runtime-smoke.mjs), [sequence-production.mjs](../../../../tests/sequence-production.mjs)

Public entry   `nexusengine/domains/runtime/sequence`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`runtime-sequence-kit`](kits/sequence-kit/index.js) | `createSequenceKit` from `nexusengine/domains/runtime/sequence` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../README.md) before changing the consumer.

For a Sequence, inspect `sequence.firstFinished` from `runtime-sequence-kit`. Match its ports before binding a step.

- Inputs — `first (handle)`, `second (handle)`
- Optional inputs — None declared
- Outputs — `firstWon (boolean)`, `result (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored story, game missions, renderer timelines.
<!-- End generated domain guide. -->
