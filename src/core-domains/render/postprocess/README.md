<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Postprocess · `n:render:postprocess`

Own portable image processing.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:postprocess postprocess-graph-kit` from the checkout root. Look for `createPostprocessGraphKit` and its public entry.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-render-flight.mjs](../../../../tests/core-domains/core-render-flight.mjs)

Public entry   `nexusengine/domains/render/postprocess`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`postprocess-graph-kit`](kits/postprocess-graph-kit/index.js) | `createPostprocessGraphKit` from `nexusengine/domains/render/postprocess/postprocess-graph` | None declared |
| [`tone-map-kit`](kits/tone-map-kit/index.js) | `createToneMapKit` from `nexusengine/domains/render/postprocess/tone-map` | None declared |
| [`color-grade-kit`](kits/color-grade-kit/index.js) | `createColorGradeKit` from `nexusengine/domains/render/postprocess/color-grade` | None declared |
| [`bloom-kit`](kits/bloom-kit/index.js) | `createBloomKit` from `nexusengine/domains/render/postprocess/bloom` | None declared |
| [`ambient-occlusion-kit`](kits/ambient-occlusion-kit/index.js) | `createAmbientOcclusionKit` from `nexusengine/domains/render/postprocess/ambient-occlusion` | None declared |
| [`screen-space-reflection-kit`](kits/screen-space-reflection-kit/index.js) | `createScreenSpaceReflectionKit` from `nexusengine/domains/render/postprocess/screen-space-reflection` | None declared |
| [`motion-blur-kit`](kits/motion-blur-kit/index.js) | `createMotionBlurKit` from `nexusengine/domains/render/postprocess/motion-blur` | None declared |
| [`depth-of-field-kit`](kits/depth-of-field-kit/index.js) | `createDepthOfFieldKit` from `nexusengine/domains/render/postprocess/depth-of-field` | None declared |
| [`temporal-upscale-kit`](kits/temporal-upscale-kit/index.js) | `createTemporalUpscaleKit` from `nexusengine/domains/render/postprocess/temporal-upscale` | None declared |
| [`anti-aliasing-kit`](kits/anti-aliasing-kit/index.js) | `createAntiAliasingKit` from `nexusengine/domains/render/postprocess/anti-aliasing` | None declared |
| [`postprocess-debug-kit`](kits/postprocess-debug-kit/index.js) | `createPostprocessDebugKit` from `nexusengine/domains/render/postprocess/postprocess-debug` | None declared |

For a Sequence, inspect `renderPostprocessGraph.evaluate` from `postprocess-graph-kit`. Match its ports before binding a step.

- Inputs — `passes (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world state, native handles.
<!-- End generated domain guide. -->
