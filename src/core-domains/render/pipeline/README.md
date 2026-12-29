# Render Layer Graph Kit

Renderer-agnostic Render pipeline kit for declaring pass order, dependencies, resource reads/writes, depth policy, blending policy, and the final scene-content boundary.

It does not create renderer objects or submit GPU commands. Renderer adapters consume the validated ordered graph.

## Core API

```js
import {
  createRenderPassContract,
  createRenderLayerGraph,
  validateRenderLayerGraph,
  createRenderLayerGraphKit
} from "nexusengine/domains/render/pipeline";
```

A graph is deterministic, snapshot-safe, and rejects cycles, unresolved resources, transparent depth writes, missing dependencies, and authored scene content after the declared final scene pass.

<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
## Render Pipeline · `n:render:pipeline`

Validate rendering state and order attachment execution.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:pipeline render-pass-kit` from the checkout root. Look for `createRenderPassKit` and its public entry.

- Required tokens — `n:render`, `render:pass-schema`
- Optional tokens — None declared
- Contract evidence — [core-render-execution.mjs](../../../../tests/core-domains/core-render-execution.mjs)

Public entry   `nexusengine/domains/render/pipeline`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-pass-kit`](kits/render-pass-kit/index.js) | `createRenderPassKit` from `nexusengine/domains/render/pipeline/render-pass` | None declared |
| [`render-graph-kit`](kits/render-graph-kit/index.js) | `createRenderGraphKit` from `nexusengine/domains/render/pipeline/render-graph` | None declared |
| [`render-graph-validation-kit`](kits/render-graph-validation-kit/index.js) | `createRenderGraphValidationKit` from `nexusengine/domains/render/pipeline/render-graph-validation` | None declared |
| [`render-attachment-kit`](kits/render-attachment-kit/index.js) | `createRenderAttachmentKit` from `nexusengine/domains/render/pipeline/render-attachment` | None declared |
| [`color-attachment-kit`](kits/color-attachment-kit/index.js) | `createColorAttachmentKit` from `nexusengine/domains/render/pipeline/color-attachment` | None declared |
| [`depth-attachment-kit`](kits/depth-attachment-kit/index.js) | `createDepthAttachmentKit` from `nexusengine/domains/render/pipeline/depth-attachment` | None declared |
| [`stencil-attachment-kit`](kits/stencil-attachment-kit/index.js) | `createStencilAttachmentKit` from `nexusengine/domains/render/pipeline/stencil-attachment` | None declared |
| [`resolve-attachment-kit`](kits/resolve-attachment-kit/index.js) | `createResolveAttachmentKit` from `nexusengine/domains/render/pipeline/resolve-attachment` | None declared |
| [`pipeline-state-kit`](kits/pipeline-state-kit/index.js) | `createPipelineStateKit` from `nexusengine/domains/render/pipeline/pipeline-state` | None declared |
| [`depth-state-kit`](kits/depth-state-kit/index.js) | `createDepthStateKit` from `nexusengine/domains/render/pipeline/depth-state` | None declared |
| [`stencil-state-kit`](kits/stencil-state-kit/index.js) | `createStencilStateKit` from `nexusengine/domains/render/pipeline/stencil-state` | None declared |
| [`blend-state-kit`](kits/blend-state-kit/index.js) | `createBlendStateKit` from `nexusengine/domains/render/pipeline/blend-state` | None declared |
| [`raster-state-kit`](kits/raster-state-kit/index.js) | `createRasterStateKit` from `nexusengine/domains/render/pipeline/raster-state` | None declared |
| [`culling-state-kit`](kits/culling-state-kit/index.js) | `createCullingStateKit` from `nexusengine/domains/render/pipeline/culling-state` | None declared |
| [`polygon-offset-kit`](kits/polygon-offset-kit/index.js) | `createPolygonOffsetKit` from `nexusengine/domains/render/pipeline/polygon-offset` | None declared |
| [`pipeline-cache-kit`](kits/pipeline-cache-kit/index.js) | `createPipelineCacheKit` from `nexusengine/domains/render/pipeline/pipeline-cache` | None declared |
| [`render-layer-graph-kit`](index.js) | `createRenderLayerGraphKit` from `nexusengine/domains/render/pipeline` | None declared |

For a Sequence, inspect `renderPass.compile` from `render-pass-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `config (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — concrete backend allocation.
<!-- End generated domain guide. -->
