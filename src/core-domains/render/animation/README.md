<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Animation · `n:render:animation`

Skin and deform indexed geometry.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:animation animation-render-state-kit` from the checkout root. Look for `createAnimationRenderStateKit` and its public entry.

- Required tokens — `n:render`, `render:morph-target`, `render:skinning-buffer`
- Optional tokens — None declared
- Contract evidence — [core-render-motion.mjs](../../../../tests/core-domains/core-render-motion.mjs)

Public entry   `nexusengine/domains/render/animation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`animation-render-state-kit`](kits/animation-render-state-kit/index.js) | `createAnimationRenderStateKit` from `nexusengine/domains/render/animation/animation-render-state` | None declared |
| [`pose-upload-kit`](kits/pose-upload-kit/index.js) | `createPoseUploadKit` from `nexusengine/domains/render/animation/pose-upload` | None declared |
| [`skinning-render-kit`](kits/skinning-render-kit/index.js) | `createSkinningRenderKit` from `nexusengine/domains/render/animation/skinning-render` | None declared |
| [`skeletal-buffer-kit`](kits/skeletal-buffer-kit/index.js) | `createSkeletalBufferKit` from `nexusengine/domains/render/animation/skeletal-buffer` | None declared |
| [`morph-render-kit`](kits/morph-render-kit/index.js) | `createMorphRenderKit` from `nexusengine/domains/render/animation/morph-render` | None declared |
| [`blend-render-kit`](kits/blend-render-kit/index.js) | `createBlendRenderKit` from `nexusengine/domains/render/animation/blend-render` | None declared |
| [`gpu-animation-kit`](kits/gpu-animation-kit/index.js) | `createGpuAnimationKit` from `nexusengine/domains/render/animation/gpu-animation` | None declared |
| [`animation-culling-kit`](kits/animation-culling-kit/index.js) | `createAnimationCullingKit` from `nexusengine/domains/render/animation/animation-culling` | None declared |

For a Sequence, inspect `renderAnimationRenderState.evaluate` from `animation-render-state-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — animation timelines or native handles.
<!-- End generated domain guide. -->
