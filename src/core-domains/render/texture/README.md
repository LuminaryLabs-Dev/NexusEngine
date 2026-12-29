<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Texture · `n:render:texture`

Own portable logical Texture descriptors, typed views, formats, mip plans, streaming records, and proven subresource residency.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:texture texture-format-kit` from the checkout root. Look for `createTextureFormatKit` and its public entry.

- Required tokens — `n:render`, `n:render:buffer`, `n:render:resource`, `render:buffer-resource`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/texture`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`texture-format-kit`](kits/texture-format-kit/index.js) | `createTextureFormatKit` from `nexusengine/domains/render/texture/format` | `n:render:resource` |
| [`texture-resource-kit`](kits/texture-resource-kit/index.js) | `createTextureResourceKit` from `nexusengine/domains/render/texture/resource` | `n:render:resource`, `render:resource-identity`, `render:resource-lifecycle`, `render:texture-format` |
| [`texture-2d-kit`](kits/texture-2d-kit/index.js) | `createTexture2DKit` from `nexusengine/domains/render/texture/2d` | `n:render:texture`, `render:texture-resource` |
| [`texture-cube-kit`](kits/texture-cube-kit/index.js) | `createTextureCubeKit` from `nexusengine/domains/render/texture/cube` | `n:render:texture`, `render:texture-resource` |
| [`texture-array-kit`](kits/texture-array-kit/index.js) | `createTextureArrayKit` from `nexusengine/domains/render/texture/array` | `n:render:texture`, `render:texture-resource` |
| [`render-target-texture-kit`](kits/render-target-texture-kit/index.js) | `createRenderTargetTextureKit` from `nexusengine/domains/render/texture/render-target` | `n:render:texture`, `render:texture-format`, `render:texture-resource` |
| [`depth-texture-kit`](kits/depth-texture-kit/index.js) | `createDepthTextureKit` from `nexusengine/domains/render/texture/depth` | `n:render:texture`, `render:texture-format`, `render:texture-resource` |
| [`shadow-texture-kit`](kits/shadow-texture-kit/index.js) | `createShadowTextureKit` from `nexusengine/domains/render/texture/shadow` | `n:render:texture`, `render:depth-texture`, `render:texture-resource` |
| [`mipmap-kit`](kits/mipmap-kit/index.js) | `createMipmapKit` from `nexusengine/domains/render/texture/mipmap` | `n:render:texture`, `render:texture-resource` |
| [`texture-stream-kit`](kits/texture-stream-kit/index.js) | `createTextureStreamKit` from `nexusengine/domains/render/texture/stream` | `n:render:texture`, `render:buffer-resource`, `render:device-queue`, `render:resource-lifecycle`, `render:texture-format`, `render:texture-mipmap`, `render:texture-resource` |
| [`texture-residency-kit`](kits/texture-residency-kit/index.js) | `createTextureResidencyKit` from `nexusengine/domains/render/texture/residency` | `n:render:texture`, `render:resource-lifecycle`, `render:texture-resource`, `render:texture-stream` |

If installation reports `n:render:resource` missing, check the provider in [`n:render:resource`](../resource/README.md) before changing the consumer.

For a Sequence, inspect `renderTextureFormats.get` from `texture-format-kit`. Match its ports before binding a step.

- Inputs — `recordId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — Buffer staging byte ownership, GPU handles allocation upload mip generation eviction or repair, Pipeline attachment or pass execution, Presentation material image lighting or authored shadow meaning, Render Resource identity or whole-resource lifecycle, provider-specific format enums, source image content or decoding.
<!-- End generated domain guide. -->
