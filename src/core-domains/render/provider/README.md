<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Provider · `n:render:provider`

Own render backend admission and selection.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:provider render-provider-registry-kit` from the checkout root. Look for `createRenderProviderRegistryKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-flight.mjs](../../../../tests/core-domains/core-render-flight.mjs)

Public entry   `nexusengine/domains/render/provider`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-provider-registry-kit`](kits/render-provider-registry-kit/index.js) | `createRenderProviderRegistryKit` from `nexusengine/domains/render/provider/render-provider-registry` | None declared |
| [`render-provider-selection-kit`](kits/render-provider-selection-kit/index.js) | `createRenderProviderSelectionKit` from `nexusengine/domains/render/provider/render-provider-selection` | None declared |
| [`render-provider-capability-kit`](kits/render-provider-capability-kit/index.js) | `createRenderProviderCapabilityKit` from `nexusengine/domains/render/provider/render-provider-capability` | None declared |
| [`render-provider-health-kit`](kits/render-provider-health-kit/index.js) | `createRenderProviderHealthKit` from `nexusengine/domains/render/provider/render-provider-health` | None declared |
| [`render-provider-fallback-kit`](kits/render-provider-fallback-kit/index.js) | `createRenderProviderFallbackKit` from `nexusengine/domains/render/provider/render-provider-fallback` | None declared |
| [`render-provider-version-kit`](kits/render-provider-version-kit/index.js) | `createRenderProviderVersionKit` from `nexusengine/domains/render/provider/render-provider-version` | None declared |
| [`render-provider-integrity-kit`](kits/render-provider-integrity-kit/index.js) | `createRenderProviderIntegrityKit` from `nexusengine/domains/render/provider/render-provider-integrity` | None declared |

For a Sequence, inspect `renderProviderRegistry.evaluate` from `render-provider-registry-kit`. Match its ports before binding a step.

- Inputs — `providers (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world state, native handles.
<!-- End generated domain guide. -->
