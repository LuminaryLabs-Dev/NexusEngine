<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Diagnostics · `n:physics:diagnostics`

Report bounded evidence without feeding telemetry into solver state.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:diagnostics physics-body-report-kit` from the checkout root. Look for `createPhysicsBodyReportKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/diagnostics`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`physics-body-report-kit`](kits/physics-body-report-kit/index.js) | `createPhysicsBodyReportKit` from `nexusengine/domains/physics/diagnostics/physics-body-report` | None declared |
| [`physics-contact-report-kit`](kits/physics-contact-report-kit/index.js) | `createPhysicsContactReportKit` from `nexusengine/domains/physics/diagnostics/physics-contact-report` | None declared |
| [`physics-query-report-kit`](kits/physics-query-report-kit/index.js) | `createPhysicsQueryReportKit` from `nexusengine/domains/physics/diagnostics/physics-query-report` | None declared |
| [`physics-capability-report-kit`](kits/physics-capability-report-kit/index.js) | `createPhysicsCapabilityReportKit` from `nexusengine/domains/physics/diagnostics/physics-capability-report` | None declared |
| [`physics-debug-descriptor-kit`](kits/physics-debug-descriptor-kit/index.js) | `createPhysicsDebugDescriptorKit` from `nexusengine/domains/physics/diagnostics/physics-debug-descriptor` | None declared |
| [`physics-error-report-kit`](kits/physics-error-report-kit/index.js) | `createPhysicsErrorReportKit` from `nexusengine/domains/physics/diagnostics/physics-error-report` | None declared |
| [`physics-performance-kit`](kits/physics-performance-kit/index.js) | `createPhysicsPerformanceKit` from `nexusengine/domains/physics/diagnostics/physics-performance` | None declared |
| [`physics-step-report-kit`](kits/physics-step-report-kit/index.js) | `createPhysicsStepReportKit` from `nexusengine/domains/physics/diagnostics/physics-step-report` | None declared |

For a Sequence, inspect `physicsBodyReport.bodyReport` from `physics-body-report-kit`. Match its ports before binding a step.

- Inputs — `registry (data)`
- Optional inputs — `capacity (data)`, `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
