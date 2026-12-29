<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Resource · `n:render:resource`

Own portable Render execution-resource identity, references, semantic residency, accounting, operation receipts, and lifecycle state.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:resource render-resource-contract-kit` from the checkout root. Look for `createRenderResourceContractKit` and its public entry.

- Required tokens — `n:render`, `render:device-contract`, `render:device-lifecycle`, `render:device-memory`, `render:device-queue`, `render:resource-schema`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/resource`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-resource-contract-kit`](kits/render-resource-contract-kit/index.js) | `createRenderResourceContractKit` from `nexusengine/domains/render/resource/contract` | `n:render`, `render:device-contract`, `render:resource-schema` |
| [`resource-identity-kit`](kits/resource-identity-kit/index.js) | `createResourceIdentityKit` from `nexusengine/domains/render/resource/identity` | `n:render:resource`, `render:resource-schema` |
| [`resource-state-kit`](kits/resource-state-kit/index.js) | `createResourceStateKit` from `nexusengine/domains/render/resource/state` | `n:render:resource` |
| [`resource-reference-kit`](kits/resource-reference-kit/index.js) | `createResourceReferenceKit` from `nexusengine/domains/render/resource/reference` | `n:render:resource`, `render:resource-identity` |
| [`resource-integrity-kit`](kits/resource-integrity-kit/index.js) | `createResourceIntegrityKit` from `nexusengine/domains/render/resource/integrity` | `n:render:resource`, `render:resource-identity` |
| [`resource-cache-kit`](kits/resource-cache-kit/index.js) | `createResourceCacheKit` from `nexusengine/domains/render/resource/cache` | `n:render:resource`, `render:resource-identity`, `render:resource-integrity` |
| [`resource-budget-kit`](kits/resource-budget-kit/index.js) | `createResourceBudgetKit` from `nexusengine/domains/render/resource/budget` | `n:render:resource`, `render:device-memory`, `render:resource-identity` |
| [`resource-upload-kit`](kits/resource-upload-kit/index.js) | `createResourceUploadKit` from `nexusengine/domains/render/resource/upload` | `n:render:resource`, `render:device-lifecycle`, `render:device-queue`, `render:resource-identity`, `render:resource-integrity` |
| [`resource-release-kit`](kits/resource-release-kit/index.js) | `createResourceReleaseKit` from `nexusengine/domains/render/resource/release` | `n:render:resource`, `render:device-lifecycle`, `render:resource-identity`, `render:resource-reference` |
| [`resource-lifecycle-kit`](kits/resource-lifecycle-kit/index.js) | `createResourceLifecycleKit` from `nexusengine/domains/render/resource/lifecycle` | `n:render:resource`, `render:resource-identity`, `render:resource-integrity`, `render:resource-reference`, `render:resource-release`, `render:resource-state`, `render:resource-upload` |

If installation reports `n:render` missing, check the provider in [`n:render`](../README.md) before changing the consumer.

For a Sequence, inspect `renderResourceContract.inspect` from `render-resource-contract-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — GPU or backend handles, actual device allocation, cache eviction execution, command encoding or provider execution, host surface lifecycle, resource repair, source asset decoding or content storage.
<!-- End generated domain guide. -->
