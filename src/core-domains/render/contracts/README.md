<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Contracts · `n:render:contracts`

Own portable Render provider, resource, frame, resolved-pass, shader-interface, and event boundary schemas.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:contracts render-provider-contract-kit` from the checkout root. Look for `createRenderProviderContractKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/contracts`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-provider-contract-kit`](kits/render-provider-contract-kit/index.js) | `createRenderProviderContractKit` from `nexusengine/domains/render/provider-contract` | `n:render` |
| [`render-resource-schema-kit`](kits/render-resource-schema-kit/index.js) | `createRenderResourceSchemaKit` from `nexusengine/domains/render/resource-schema` | `n:render` |
| [`render-frame-schema-kit`](kits/render-frame-schema-kit/index.js) | `createRenderFrameSchemaKit` from `nexusengine/domains/render/frame-schema` | `n:render` |
| [`render-pass-schema-kit`](kits/render-pass-schema-kit/index.js) | `createRenderPassSchemaKit` from `nexusengine/domains/render/pass-schema` | `n:render` |
| [`shader-schema-kit`](kits/shader-schema-kit/index.js) | `createShaderSchemaKit` from `nexusengine/domains/render/shader-schema` | `n:render` |
| [`render-event-schema-kit`](kits/render-event-schema-kit/index.js) | `createRenderEventSchemaKit` from `nexusengine/domains/render/event-schema` | `n:render` |

If installation reports `n:render` missing, check the provider in [`n:render`](../README.md) before changing the consumer.

For a Sequence, inspect `renderResourceSchema.inspectResource` from `render-resource-schema-kit`. Match its ports before binding a step.

- Inputs — `resource (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — GPU resource allocation, Presentation graph ownership, concrete backend handles, frame execution, shader compilation.
<!-- End generated domain guide. -->
