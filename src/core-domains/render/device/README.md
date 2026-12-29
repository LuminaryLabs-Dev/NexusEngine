<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Device · `n:render:device`

Own portable Render device contracts, capability negotiation, semantic accounting, lifecycle, loss, and diagnostics.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:device render-device-contract-kit` from the checkout root. Look for `createRenderDeviceContractKit` and its public entry.

- Required tokens — `n:render`, `render:installation`, `render:provider-contract`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/device`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-device-contract-kit`](kits/render-device-contract-kit/index.js) | `createRenderDeviceContractKit` from `nexusengine/domains/render/device/contract` | `n:render`, `render:provider-contract` |
| [`device-feature-kit`](kits/device-feature-kit/index.js) | `createDeviceFeatureKit` from `nexusengine/domains/render/device/feature` | `n:render:device`, `render:device-contract` |
| [`device-limit-kit`](kits/device-limit-kit/index.js) | `createDeviceLimitKit` from `nexusengine/domains/render/device/limit` | `n:render:device`, `render:device-contract` |
| [`device-capability-kit`](kits/device-capability-kit/index.js) | `createDeviceCapabilityKit` from `nexusengine/domains/render/device/capability` | `n:render:device`, `render:device-contract`, `render:device-feature`, `render:device-limit` |
| [`device-memory-kit`](kits/device-memory-kit/index.js) | `createDeviceMemoryKit` from `nexusengine/domains/render/device/memory` | `n:render:device`, `render:device-capability`, `render:device-contract`, `render:device-limit` |
| [`device-queue-kit`](kits/device-queue-kit/index.js) | `createDeviceQueueKit` from `nexusengine/domains/render/device/queue` | `n:render:device`, `render:device-capability`, `render:device-contract`, `render:device-feature` |
| [`device-lifecycle-kit`](kits/device-lifecycle-kit/index.js) | `createDeviceLifecycleKit` from `nexusengine/domains/render/device/lifecycle` | `n:render:device`, `render:device-capability`, `render:device-contract`, `render:installation` |
| [`device-loss-kit`](kits/device-loss-kit/index.js) | `createDeviceLossKit` from `nexusengine/domains/render/device/loss` | `n:render:device`, `render:device-contract`, `render:device-lifecycle` |
| [`device-diagnostics-kit`](kits/device-diagnostics-kit/index.js) | `createDeviceDiagnosticsKit` from `nexusengine/domains/render/device/diagnostics` | `n:render:device`, `render:device-capability`, `render:device-lifecycle`, `render:device-loss`, `render:device-memory`, `render:device-queue` |

If installation reports `n:render` missing, check the provider in [`n:render`](../README.md) before changing the consumer.

For a Sequence, inspect `renderDeviceContract.inspect` from `render-device-contract-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — GPU or backend handles, actual memory allocation, command encoding or queue execution, host surface lifecycle, provider repair, target packaging.
<!-- End generated domain guide. -->
