<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Lifecycle · `n:render:lifecycle`

Own provider-neutral Render composition installation, startup, shutdown, reset, snapshot, and recovery state.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:lifecycle render-installation-kit` from the checkout root. Look for `createRenderInstallationKit` and its public entry.

- Required tokens — `n:render`, `render:provider-contract`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/lifecycle`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-installation-kit`](kits/render-installation-kit/index.js) | `createRenderInstallationKit` from `nexusengine/domains/render/lifecycle/installation` | `n:render`, `render:provider-contract` |
| [`render-startup-kit`](kits/render-startup-kit/index.js) | `createRenderStartupKit` from `nexusengine/domains/render/lifecycle/startup` | `render:installation`, `render:provider-contract` |
| [`render-shutdown-kit`](kits/render-shutdown-kit/index.js) | `createRenderShutdownKit` from `nexusengine/domains/render/lifecycle/shutdown` | `render:installation`, `render:startup` |
| [`render-recovery-kit`](kits/render-recovery-kit/index.js) | `createRenderRecoveryKit` from `nexusengine/domains/render/lifecycle/recovery` | `render:installation`, `render:provider-contract`, `render:startup` |
| [`render-reset-kit`](kits/render-reset-kit/index.js) | `createRenderResetKit` from `nexusengine/domains/render/lifecycle/reset` | `render:installation`, `render:recovery`, `render:shutdown`, `render:startup` |
| [`render-snapshot-kit`](kits/render-snapshot-kit/index.js) | `createRenderSnapshotKit` from `nexusengine/domains/render/lifecycle/snapshot` | `render:installation`, `render:recovery`, `render:reset`, `render:shutdown`, `render:startup` |

If installation reports `n:render` missing, check the provider in [`n:render`](../README.md) before changing the consumer.

For a Sequence, inspect `renderStartup.getStatus` from `render-startup-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — GPU resource ownership, engine or Kit runtime lifecycle, frame execution, host surface lifecycle, provider implementation or execution.
<!-- End generated domain guide. -->
