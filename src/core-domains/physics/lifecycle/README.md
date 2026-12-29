<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Lifecycle · `n:physics:lifecycle`

Own deterministic installation, startup, stepping, shutdown, reset, and snapshot orchestration contracts.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:lifecycle physics-installation-kit` from the checkout root. Look for `createPhysicsInstallationKit` and its public entry.

- Required tokens — `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:provider-contract`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-canonical-domain-contract-smoke.mjs](../../../../tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs)

Public entry   `nexusengine/domains/physics/lifecycle`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`physics-installation-kit`](kits/physics-installation-kit/index.js) | `createPhysicsInstallationKit` from `nexusengine/domains/physics/lifecycle/installation` | `n:physics`, `physics:provider-contract` |
| [`physics-startup-kit`](kits/physics-startup-kit/index.js) | `createPhysicsStartupKit` from `nexusengine/domains/physics/lifecycle/startup` | `physics:installation`, `physics:provider-contract` |
| [`physics-step-kit`](kits/physics-step-kit/index.js) | `createPhysicsStepKit` from `nexusengine/domains/physics/lifecycle/step` | `physics:command-schema`, `physics:event-schema`, `physics:installation`, `physics:startup`, `physics:state-schema` |
| [`physics-shutdown-kit`](kits/physics-shutdown-kit/index.js) | `createPhysicsShutdownKit` from `nexusengine/domains/physics/lifecycle/shutdown` | `physics:installation`, `physics:startup` |
| [`physics-reset-kit`](kits/physics-reset-kit/index.js) | `createPhysicsResetKit` from `nexusengine/domains/physics/lifecycle/reset` | `physics:installation`, `physics:shutdown`, `physics:startup`, `physics:step` |
| [`physics-snapshot-kit`](kits/physics-snapshot-kit/index.js) | `createPhysicsSnapshotKit` from `nexusengine/domains/physics/lifecycle/snapshot` | `physics:installation`, `physics:reset`, `physics:shutdown`, `physics:startup`, `physics:step` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsStartup.getStatus` from `physics-startup-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — body or collider state, concrete provider execution, render frame lifecycle, solver implementation.
<!-- End generated domain guide. -->
