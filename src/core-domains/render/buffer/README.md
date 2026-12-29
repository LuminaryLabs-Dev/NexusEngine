<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Buffer · `n:render:buffer`

Own portable logical Buffer descriptors, explicit layouts, semantic typed views, and bounded provider update receipts.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:buffer buffer-resource-kit` from the checkout root. Look for `createBufferResourceKit` and its public entry.

- Required tokens — `n:render`, `n:render:resource`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/buffer`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`buffer-resource-kit`](kits/buffer-resource-kit/index.js) | `createBufferResourceKit` from `nexusengine/domains/render/buffer/resource` | `n:render:resource`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle` |
| [`buffer-layout-kit`](kits/buffer-layout-kit/index.js) | `createBufferLayoutKit` from `nexusengine/domains/render/buffer/layout` | `n:render:buffer`, `render:buffer-resource` |
| [`vertex-buffer-kit`](kits/vertex-buffer-kit/index.js) | `createVertexBufferKit` from `nexusengine/domains/render/buffer/vertex` | `n:render:buffer`, `render:buffer-layout`, `render:buffer-resource` |
| [`index-buffer-kit`](kits/index-buffer-kit/index.js) | `createIndexBufferKit` from `nexusengine/domains/render/buffer/index` | `n:render:buffer`, `render:buffer-resource` |
| [`uniform-buffer-kit`](kits/uniform-buffer-kit/index.js) | `createUniformBufferKit` from `nexusengine/domains/render/buffer/uniform` | `n:render:buffer`, `render:buffer-layout`, `render:buffer-resource` |
| [`storage-buffer-kit`](kits/storage-buffer-kit/index.js) | `createStorageBufferKit` from `nexusengine/domains/render/buffer/storage` | `n:render:buffer`, `render:buffer-layout`, `render:buffer-resource` |
| [`instance-buffer-kit`](kits/instance-buffer-kit/index.js) | `createInstanceBufferKit` from `nexusengine/domains/render/buffer/instance` | `n:render:buffer`, `render:buffer-layout`, `render:buffer-resource` |
| [`indirect-buffer-kit`](kits/indirect-buffer-kit/index.js) | `createIndirectBufferKit` from `nexusengine/domains/render/buffer/indirect` | `n:render:buffer`, `render:buffer-resource` |

If installation reports `n:render:resource` missing, check the provider in [`n:render:resource`](../resource/README.md) before changing the consumer.

For a Sequence, inspect `renderBuffers.get` from `buffer-resource-kit`. Match its ports before binding a step.

- Inputs — `identityId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — Device memory capacity or queue execution, GPU handles allocation or mapping, Geometry mesh or Texture meaning, Render resource identity or residency, provider byte transfer or command execution, source asset bytes or decoding.
<!-- End generated domain guide. -->
