<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Runtime Startup · `n:runtime:startup`

Own launch truth, preparation facts, continuation choice, structured failure, and readiness receipts.

[Runtime exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:runtime:startup runtime-startup-kit` from the checkout root. Look for `createStartupKit` and its public entry.

- Required tokens — `n:runtime`
- Optional tokens — `n:asset`
- Contract evidence — [core-assets-startup-bridge-smoke.mjs](../../../../tests/core-kits/core-assets-startup-bridge-smoke.mjs), [core-startup-domain-smoke.mjs](../../../../tests/core-kits/core-startup-domain-smoke.mjs)

Public entry   `nexusengine/domains/runtime/startup`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`runtime-startup-kit`](kits/startup-kit/index.js) | `createStartupKit` from `nexusengine/domains/runtime/startup` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../README.md) before changing the consumer.

For a Sequence, inspect `startup.getDescriptor` from `runtime-startup-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — application routes, asset transport, platform window lifecycle, renderer startup.
<!-- End generated domain guide. -->
