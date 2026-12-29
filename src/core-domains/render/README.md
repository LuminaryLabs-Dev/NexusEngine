# Render Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:render`
- Status: `stable-candidate`
- Registry SHA-256: `7e4758c03a0dad945ed6dbf4a7e0a89f425e4f491c8a276f3e6a790828d50e38`
- Public entry: `nexusengine/domains/render`

## Try it

Describe a render surface once and reuse its identity across a window and viewport.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-render-surface-smoke.mjs).

```bash
node tests/core-domains/core-render-surface-smoke.mjs
```

Follow `normalizeSurfaceDescriptor` and call `n.renderSurfaces.define` twice with `surface:define:main`. Trace `surface:main` into the window's `surfaceId`.

**Expected result**   The surface can be cloned. The first call reports creation and the repeated call returns the same receipt. These assertions cover portable records only.

**If it fails**   If the descriptor cannot travel between hosts, check for canvas or GPU handles in the record. Keep native objects with the provider and pass stable IDs between Kits.

Continue to [`n:render:surface`](surface/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own the canonical backend-neutral render-execution boundary and compose its atomic capability subdomains.

## Owns

- Render domain identity
- Render execution capability catalog
- camera integration, bridges, provider selection, capture, XR and diagnostics
- geometry, lighting, pipeline, frames, scene batching, visibility, animation, effects and postprocessing
- provider-neutral Render contracts, lifecycle, portable device state, Surface state, resource state, Buffer state, Texture state, Shader state

## Does Not Own

- Presentation descriptor ownership
- authored visual content
- host surface implementation
- raw backend handles in portable state
- shared physical GPU ownership
- target packaging

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:render:contracts`](contracts/README.md) | Own portable Render provider, resource, frame, resolved-pass, shader-interface, and event boundary schemas. |
| [`n:render:lifecycle`](lifecycle/README.md) | Own provider-neutral Render composition installation, startup, shutdown, reset, snapshot, and recovery state. |
| [`n:render:device`](device/README.md) | Own portable Render device contracts, capability negotiation, semantic accounting, lifecycle, loss, and diagnostics. |
| [`n:render:surface`](surface/README.md) | Own portable output-surface descriptors, logical regions, format choices, and deterministic transition intents. |
| [`n:render:resource`](resource/README.md) | Own portable Render execution-resource identity, references, semantic residency, accounting, operation receipts, and lifecycle state. |
| [`n:render:buffer`](buffer/README.md) | Own portable logical Buffer descriptors, explicit layouts, semantic typed views, and bounded provider update receipts. |
| [`n:render:texture`](texture/README.md) | Own portable logical Texture descriptors, typed views, formats, mip plans, streaming records, and proven subresource residency. |
| [`n:render:shader`](shader/README.md) | Own provider-neutral Shader source lineage, module and program composition, variants, compile state, reflection observations, and semantic cache links. |
| [`n:render:geometry`](geometry/README.md) | Indexed triangle data, layout validation and deformation inputs. |
| [`n:render:lighting`](lighting/README.md) | Evaluate material lighting, light sets and shadow visibility. |
| [`n:render:frame`](frame/README.md) | Sequence frame submission and device recovery. |
| [`n:render:scene`](scene/README.md) | Order scene instances and build draw batches. |
| [`n:render:animation`](animation/README.md) | Skin and deform indexed geometry. |
| [`n:render:effects`](effects/README.md) | Prepare effect samples and graph passes. |
| [`n:render:bridge`](bridge/README.md) | Own published world and view projections. |
| [`n:render:capture`](capture/README.md) | Own portable RGBA frame extraction. |
| [`n:render:diagnostics`](diagnostics/README.md) | Own observed rendering metrics. |
| [`n:render:postprocess`](postprocess/README.md) | Own portable image processing. |
| [`n:render:provider`](provider/README.md) | Own render backend admission and selection. |
| [`n:render:xr`](xr/README.md) | Own portable XR frame and swapchain contracts. |
| [`n:render:visibility`](visibility/README.md) | Determine multi-view visibility and detail. |
| [`n:render:pipeline`](pipeline/README.md) | Validate rendering state and order attachment execution. |
| [`n:render:batch`](batch/README.md) | Own portable rendering batch state and validation. |
| [`n:render:execution`](README.md#domain-render-execution) | Own realization-family semantics for portable Render work. |
| [`n:render:execution:gpu`](README.md#domain-render-execution-gpu) | Own semantics common to GPU-class rendering over Host GPU resources. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `render-domain-contract-kit` | `nexusengine/domains/render/contract` | Expose the canonical backend-neutral Render ownership and execution-contract boundary. |
| `render-provider-contract-kit` | `nexusengine/domains/render/provider-contract` | Validate concrete Render providers without executing or retaining provider code or handles. |
| `render-resource-schema-kit` | `nexusengine/domains/render/resource-schema` | Validate and normalize portable Render resource records without exposing backend handles. |
| `render-frame-schema-kit` | `nexusengine/domains/render/frame-schema` | Validate and normalize portable Render frame execution records. |
| `render-pass-schema-kit` | `nexusengine/domains/render/pass-schema` | Validate and normalize resolved provider-facing Render pass records without owning Presentation graph planning. |
| `shader-schema-kit` | `nexusengine/domains/render/shader-schema` | Validate and normalize portable shader-interface records shared by Render providers. |
| `render-event-schema-kit` | `nexusengine/domains/render/event-schema` | Validate and normalize ordered portable Render lifecycle and execution events. |
| `render-installation-kit` | `nexusengine/domains/render/lifecycle/installation` | Own the aggregate phase, provider generation and controlled handover status for one Render composition. |
| `render-startup-kit` | `nexusengine/domains/render/lifecycle/startup` | Own deterministic startup requests and provider-readiness receipts. |
| `render-shutdown-kit` | `nexusengine/domains/render/lifecycle/shutdown` | Own deterministic provider shutdown requests and completion receipts. |
| `render-recovery-kit` | `nexusengine/domains/render/lifecycle/recovery` | Coordinate deterministic recovery from a failed Render provider lifecycle without owning provider repair execution. |
| `render-reset-kit` | `nexusengine/domains/render/lifecycle/reset` | Reset composed Render lifecycle state atomically through public capability APIs. |
| `render-snapshot-kit` | `nexusengine/domains/render/lifecycle/snapshot` | Capture and atomically restore portable snapshots of composed Render lifecycle state. |
| `render-device-contract-kit` | `nexusengine/domains/render/device/contract` | Define the portable identity and ownership boundary for one Render device. |
| `device-feature-kit` | `nexusengine/domains/render/device/feature` | Own canonical Render device feature declarations and deterministic requirement negotiation. |
| `device-limit-kit` | `nexusengine/domains/render/device/limit` | Own portable Render device limit profiles and deterministic requirement checks. |
| `device-capability-kit` | `nexusengine/domains/render/device/capability` | Compose a portable Render device identity, feature set, and limit profile into one capability record. |
| `device-memory-kit` | `nexusengine/domains/render/device/memory` | Own portable memory budgets, semantic reservations, and exact-once accounting receipts. |
| `device-queue-kit` | `nexusengine/domains/render/device/queue` | Own logical Render queue descriptors and exact-once submission and completion receipts. |
| `device-lifecycle-kit` | `nexusengine/domains/render/device/lifecycle` | Own portable acquisition, readiness, loss, failure, recovery, and release state for one selected Render device. |
| `device-loss-kit` | `nexusengine/domains/render/device/loss` | Own exact-once Render device loss incidents and externally proven resolution records. |
| `device-diagnostics-kit` | `nexusengine/domains/render/device/diagnostics` | Project deterministic read-only diagnostics from public Render device capabilities. |
| `render-surface-kit` | `nexusengine/domains/render/surface/render-surface` | Own portable base Render surface descriptors and exact-once lifecycle records. |
| `surface-format-kit` | `nexusengine/domains/render/surface/format` | Own portable color, depth, alpha, sample, and HDR surface format selections. |
| `window-surface-kit` | `nexusengine/domains/render/surface/window` | Own portable window-surface descriptors without host window handles or platform transitions. |
| `offscreen-surface-kit` | `nexusengine/domains/render/surface/offscreen` | Own portable offscreen layer, sample, and usage policy while base Surface owns dimensions. |
| `swapchain-surface-kit` | `nexusengine/domains/render/surface/swapchain` | Own portable swapchain requests without creating GPU swapchains or provider handles. |
| `viewport-kit` | `nexusengine/domains/render/surface/viewport` | Own bounded portable viewport regions and depth ranges. |
| `scissor-kit` | `nexusengine/domains/render/surface/scissor` | Own bounded portable scissor regions without issuing provider commands. |
| `resize-kit` | `nexusengine/domains/render/surface/resize` | Own portable resize intents without mutating host or provider surfaces. |
| `fullscreen-kit` | `nexusengine/domains/render/surface/fullscreen` | Own portable fullscreen enter and exit intents without platform execution. |
| `render-resource-contract-kit` | `nexusengine/domains/render/resource/contract` | Define portable Render execution-resource identity, lifecycle, operation, and provider receipt contracts. |
| `resource-identity-kit` | `nexusengine/domains/render/resource/identity` | Own deterministic Render execution-resource identities, revisions, and dependency lineage. |
| `resource-state-kit` | `nexusengine/domains/render/resource/state` | Define portable Render resource phases and legal lifecycle transitions. |
| `resource-reference-kit` | `nexusengine/domains/render/resource/reference` | Own exact, portable references to Render execution-resource identities. |
| `resource-integrity-kit` | `nexusengine/domains/render/resource/integrity` | Record portable integrity comparisons for exact Render resource identities. |
| `resource-cache-kit` | `nexusengine/domains/render/resource/cache` | Index reusable provider resources by exact portable content identity and deterministic access order. |
| `resource-budget-kit` | `nexusengine/domains/render/resource/budget` | Map exact Render resource identities to existing Device Memory reservations without duplicating capacity authority. |
| `resource-upload-kit` | `nexusengine/domains/render/resource/upload` | Record exact Render resource upload requests, provider receipts, and failures against completed Device Queue submissions. |
| `resource-release-kit` | `nexusengine/domains/render/resource/release` | Record exact Render resource release requests, provider receipts, and failures after reference safety checks. |
| `resource-lifecycle-kit` | `nexusengine/domains/render/resource/lifecycle` | Own the portable lifecycle state of exact Render resource identities using explicit upload and release receipts. |
| `buffer-resource-kit` | `nexusengine/domains/render/buffer/resource` | Own portable logical Buffer records, exact content revisions, and bounded provider update receipts. |
| `buffer-layout-kit` | `nexusengine/domains/render/buffer/layout` | Own explicit portable Buffer field formats, member offsets, alignments, and stride. |
| `vertex-buffer-kit` | `nexusengine/domains/render/buffer/vertex` | Own logical Vertex Buffer views with exact resource, layout, count, and range validation. |
| `index-buffer-kit` | `nexusengine/domains/render/buffer/index` | Own logical Index Buffer views with exact resource, format, count, alignment, and range validation. |
| `uniform-buffer-kit` | `nexusengine/domains/render/buffer/uniform` | Own logical Uniform Buffer ranges with exact layout, size, and explicit dynamic-alignment validation. |
| `storage-buffer-kit` | `nexusengine/domains/render/buffer/storage` | Own logical Storage Buffer ranges with explicit access, layout, element-count, and range validation. |
| `instance-buffer-kit` | `nexusengine/domains/render/buffer/instance` | Own logical Instance Buffer views with exact resource, layout, count, and range validation. |
| `indirect-buffer-kit` | `nexusengine/domains/render/buffer/indirect` | Own logical Indirect Buffer command ranges with exact type, count, stride, alignment, and range validation. |
| `texture-format-kit` | `nexusengine/domains/render/texture/format` | Own portable Texture format aspects, block layout, and provider-neutral capability declarations. |
| `texture-resource-kit` | `nexusengine/domains/render/texture/resource` | Own exact logical Texture records derived from canonical Render Resource identities and portable formats. |
| `texture-2d-kit` | `nexusengine/domains/render/texture/2d` | Own logical 2D Texture views with exact identity and mip-range validation. |
| `texture-cube-kit` | `nexusengine/domains/render/texture/cube` | Own logical Cube Texture views with exact identity, six-face, and mip-range validation. |
| `texture-array-kit` | `nexusengine/domains/render/texture/array` | Own logical 2D Texture Array views with exact identity, layer-range, and mip-range validation. |
| `render-target-texture-kit` | `nexusengine/domains/render/texture/render-target` | Own logical color attachment Texture views with exact format and subresource qualification. |
| `depth-texture-kit` | `nexusengine/domains/render/texture/depth` | Own logical depth-stencil Texture views with exact aspect, format, and subresource qualification. |
| `shadow-texture-kit` | `nexusengine/domains/render/texture/shadow` | Own provider-neutral shadow-readable depth views without owning authored shadow policy or execution. |
| `mipmap-kit` | `nexusengine/domains/render/texture/mipmap` | Own explicit portable Texture mip-chain plans with exact contiguous levels and source identities. |
| `texture-stream-kit` | `nexusengine/domains/render/texture/stream` | Own exact Texture subresource stream requests and portable provider completion or failure receipts. |
| `texture-residency-kit` | `nexusengine/domains/render/texture/residency` | Own desired and proven resident Texture subresources derived from completed stream receipts. |
| `shader-contract-kit` | `nexusengine/domains/render/shader/contract` | Define the canonical provider-neutral Shader execution boundary and stage topology. |
| `shader-language-kit` | `nexusengine/domains/render/shader/language` | Own portable Shader language capabilities, source kinds, stages, and feature requirements. |
| `shader-source-kit` | `nexusengine/domains/render/shader/source` | Own immutable text or binary Shader source revisions and exact integrity. |
| `shader-include-kit` | `nexusengine/domains/render/shader/include` | Own immutable Shader include records and a deterministic acyclic dependency graph. |
| `shader-module-kit` | `nexusengine/domains/render/shader/module` | Own one portable Shader stage module, entry point, and exact source closure. |
| `shader-program-kit` | `nexusengine/domains/render/shader/program` | Own linked portable Shader program topology and its canonical interface. |
| `shader-variant-kit` | `nexusengine/domains/render/shader/variant` | Own exact Shader define and specialization selections with deterministic identity. |
| `shader-permutation-kit` | `nexusengine/domains/render/shader/permutation` | Own bounded deterministic Shader permutation axes and read-only expansion. |
| `shader-error-kit` | `nexusengine/domains/render/shader/error` | Normalize portable Shader diagnostics without owning compiler execution or repair. |
| `shader-compile-kit` | `nexusengine/domains/render/shader/compile` | Own exact-once logical Shader compile requests and provider completion or failure receipts. |
| `shader-reflection-kit` | `nexusengine/domains/render/shader/reflection` | Validate normalized provider reflection against the completed compile and program interface. |
| `shader-cache-kit` | `nexusengine/domains/render/shader/cache` | Link completed Shader compiles to resident shader-program Render Resources and select deterministic eviction candidates. |
| `mesh-resource-kit` | `nexusengine/domains/render/geometry/mesh-resource` | Build an indexed triangle resource with validated ranges. |
| `vertex-layout-kit` | `nexusengine/domains/render/geometry/vertex-layout` | Validate vertex semantics against logical buffer layouts. |
| `index-layout-kit` | `nexusengine/domains/render/geometry/index-layout` | Choose an index format and verify vertex bounds. |
| `submesh-kit` | `nexusengine/domains/render/geometry/submesh` | Validate material partitions on triangle boundaries. |
| `morph-target-kit` | `nexusengine/domains/render/geometry/morph-target` | Apply weighted vertex offsets. |
| `skinning-buffer-kit` | `nexusengine/domains/render/geometry/skinning-buffer` | Validate joint references and normalize skin influences. |
| `instance-geometry-kit` | `nexusengine/domains/render/geometry/instance-geometry` | Prepare finite per-instance transform matrices. |
| `terrain-geometry-kit` | `nexusengine/domains/render/geometry/terrain-geometry` | Triangulate a regular height grid with upward winding. |
| `geometry-validation-kit` | `nexusengine/domains/render/geometry/geometry-validation` | Report portable bounds and triangle counts or diagnostic failure. |
| `light-baking-kit` | `nexusengine/domains/render/lighting/light-baking` | Bake occluded direct and energy-bounded multi-bounce diffuse lighting samples. |
| `irradiance-probe-kit` | `nexusengine/domains/render/lighting/irradiance-probe` | Sample a world-space irradiance lattice. |
| `light-blending-kit` | `nexusengine/domains/render/lighting/light-blending` | Blend linear light samples by weight. |
| `light-binding-kit` | `nexusengine/domains/render/lighting/light-binding` | Bind diffuse Material parameters to a light set. |
| `directional-light-kit` | `nexusengine/domains/render/lighting/directional-light` | Sample directional irradiance. |
| `point-light-kit` | `nexusengine/domains/render/lighting/point-light` | Sample range-limited point lighting. |
| `spot-light-kit` | `nexusengine/domains/render/lighting/spot-light` | Sample conical spot lighting. |
| `area-light-kit` | `nexusengine/domains/render/lighting/area-light` | Integrate rectangular emitters by quadrature. |
| `ambient-light-kit` | `nexusengine/domains/render/lighting/ambient-light` | Sample ambient irradiance. |
| `light-cluster-kit` | `nexusengine/domains/render/lighting/light-cluster` | Partition finite lights across cluster volumes. |
| `shadow-caster-kit` | `nexusengine/domains/render/lighting/shadow-caster` | Select eligible shadow casters. |
| `shadow-map-kit` | `nexusengine/domains/render/lighting/shadow-map` | Compare receiver depth with a shadow texel. |
| `cascaded-shadow-kit` | `nexusengine/domains/render/lighting/cascaded-shadow` | Select a depth cascade. |
| `contact-shadow-kit` | `nexusengine/domains/render/lighting/contact-shadow` | Evaluate contact visibility along a depth trace. |
| `light-culling-kit` | `nexusengine/domains/render/lighting/light-culling` | Cull lights against bounding spheres. |
| `frame-lifecycle-kit` | `nexusengine/domains/render/frame/frame-lifecycle` | Validate frame state transitions. |
| `frame-request-kit` | `nexusengine/domains/render/frame/frame-request` | Normalize a frame request. |
| `frame-context-kit` | `nexusengine/domains/render/frame/frame-context` | Acquire a frame within a device generation. |
| `frame-command-kit` | `nexusengine/domains/render/frame/frame-command` | Record an ordered draw command. |
| `frame-timing-kit` | `nexusengine/domains/render/frame/frame-timing` | Calculate elapsed frame time. |
| `frame-pacing-kit` | `nexusengine/domains/render/frame/frame-pacing` | Compute a presentation deadline. |
| `frame-budget-kit` | `nexusengine/domains/render/frame/frame-budget` | Measure overrun against a refresh rate. |
| `frame-fence-kit` | `nexusengine/domains/render/frame/frame-fence` | Reject a stale completion fence. |
| `frame-submit-kit` | `nexusengine/domains/render/frame/frame-submit` | Seal a frame for submission. |
| `frame-present-kit` | `nexusengine/domains/render/frame/frame-present` | Present a completed frame once. |
| `context-loss-kit` | `nexusengine/domains/render/frame/context-loss` | Invalidate work on a lost device. |
| `frame-recovery-kit` | `nexusengine/domains/render/frame/frame-recovery` | Recover a lost context with a fresh generation. |
| `scene-render-state-kit` | `nexusengine/domains/render/scene/scene-render-state` | Apply a validated scene delta. |
| `scene-instance-kit` | `nexusengine/domains/render/scene/scene-instance` | Validate one drawable instance. |
| `scene-layer-kit` | `nexusengine/domains/render/scene/scene-layer` | Select a layer by name. |
| `scene-sort-kit` | `nexusengine/domains/render/scene/scene-sort` | Order opaque and transparent scene content. |
| `scene-batch-kit` | `nexusengine/domains/render/scene/scene-batch` | Build ordered draw groups. |
| `instance-batch-kit` | `nexusengine/domains/render/scene/instance-batch` | Flush a compatible group through the batch service. |
| `static-batch-kit` | `nexusengine/domains/render/scene/static-batch` | Select static instances. |
| `dynamic-batch-kit` | `nexusengine/domains/render/scene/dynamic-batch` | Select moving instances. |
| `transparent-sort-kit` | `nexusengine/domains/render/scene/transparent-sort` | Order translucent instances back to front. |
| `opaque-sort-kit` | `nexusengine/domains/render/scene/opaque-sort` | Order opaque instances front to back. |
| `render-order-kit` | `nexusengine/domains/render/scene/render-order` | Resolve layer priority and transparency order. |
| `animation-render-state-kit` | `nexusengine/domains/render/animation/animation-render-state` | Evaluate visible poses at the current sample time. |
| `pose-upload-kit` | `nexusengine/domains/render/animation/pose-upload` | Encode affine pose matrices for upload. |
| `skinning-render-kit` | `nexusengine/domains/render/animation/skinning-render` | Apply weighted affine skinning. |
| `skeletal-buffer-kit` | `nexusengine/domains/render/animation/skeletal-buffer` | Build joint palettes from world and inverse bind transforms. |
| `morph-render-kit` | `nexusengine/domains/render/animation/morph-render` | Apply a stack of morph targets. |
| `blend-render-kit` | `nexusengine/domains/render/animation/blend-render` | Blend corresponding vertex positions. |
| `gpu-animation-kit` | `nexusengine/domains/render/animation/gpu-animation` | Prepare normalized GPU joint and weight attributes. |
| `animation-culling-kit` | `nexusengine/domains/render/animation/animation-culling` | Decide animation work from view visibility. |
| `particle-render-kit` | `nexusengine/domains/render/effects/particle-render` | Evaluate live particle positions. |
| `trail-render-kit` | `nexusengine/domains/render/effects/trail-render` | Build an indexed trail ribbon. |
| `decal-render-kit` | `nexusengine/domains/render/effects/decal-render` | Project a decal inside local bounds. |
| `billboard-render-kit` | `nexusengine/domains/render/effects/billboard-render` | Construct a camera-facing quad. |
| `foliage-render-kit` | `nexusengine/domains/render/effects/foliage-render` | Displace foliage with a weighted wind phase. |
| `volumetric-render-kit` | `nexusengine/domains/render/effects/volumetric-render` | Integrate volume transmittance. |
| `fog-render-kit` | `nexusengine/domains/render/effects/fog-render` | Mix fog by optical depth. |
| `cloud-render-kit` | `nexusengine/domains/render/effects/cloud-render` | Composite cloud density layers. |
| `water-render-kit` | `nexusengine/domains/render/effects/water-render` | Shade a water surface with Fresnel reflection. |
| `terrain-render-kit` | `nexusengine/domains/render/effects/terrain-render` | Build terrain geometry with vertex slope attributes. |
| `presentation-render-bridge-kit` | `nexusengine/domains/render/bridge/presentation-render-bridge` | Evaluate presentation render bridge for published world and view projections. |
| `object-render-bridge-kit` | `nexusengine/domains/render/bridge/object-render-bridge` | Evaluate object render bridge for published world and view projections. |
| `world-render-bridge-kit` | `nexusengine/domains/render/bridge/world-render-bridge` | Evaluate world render bridge for published world and view projections. |
| `asset-render-bridge-kit` | `nexusengine/domains/render/bridge/asset-render-bridge` | Evaluate asset render bridge for published world and view projections. |
| `camera-render-bridge-kit` | `nexusengine/domains/render/bridge/camera-render-bridge` | Evaluate camera render bridge for published world and view projections. |
| `animation-render-bridge-kit` | `nexusengine/domains/render/bridge/animation-render-bridge` | Evaluate animation render bridge for published world and view projections. |
| `lighting-render-bridge-kit` | `nexusengine/domains/render/bridge/lighting-render-bridge` | Evaluate lighting render bridge for published world and view projections. |
| `sky-render-bridge-kit` | `nexusengine/domains/render/bridge/sky-render-bridge` | Evaluate sky render bridge for published world and view projections. |
| `terrain-render-bridge-kit` | `nexusengine/domains/render/bridge/terrain-render-bridge` | Evaluate terrain render bridge for published world and view projections. |
| `water-render-bridge-kit` | `nexusengine/domains/render/bridge/water-render-bridge` | Evaluate water render bridge for published world and view projections. |
| `render-capture-kit` | `nexusengine/domains/render/capture/render-capture` | Evaluate render capture for portable RGBA frame extraction. |
| `screenshot-kit` | `nexusengine/domains/render/capture/screenshot` | Evaluate screenshot for portable RGBA frame extraction. |
| `video-frame-kit` | `nexusengine/domains/render/capture/video-frame` | Evaluate video frame for portable RGBA frame extraction. |
| `multi-view-capture-kit` | `nexusengine/domains/render/capture/multi-view-capture` | Evaluate multi view capture for portable RGBA frame extraction. |
| `render-readback-kit` | `nexusengine/domains/render/capture/render-readback` | Evaluate render readback for portable RGBA frame extraction. |
| `capture-integrity-kit` | `nexusengine/domains/render/capture/capture-integrity` | Evaluate capture integrity for portable RGBA frame extraction. |
| `render-capability-report-kit` | `nexusengine/domains/render/diagnostics/render-capability-report` | Evaluate render capability report for observed rendering metrics. |
| `render-device-report-kit` | `nexusengine/domains/render/diagnostics/render-device-report` | Evaluate render device report for observed rendering metrics. |
| `render-resource-report-kit` | `nexusengine/domains/render/diagnostics/render-resource-report` | Evaluate render resource report for observed rendering metrics. |
| `render-frame-proof-kit` | `nexusengine/domains/render/diagnostics/render-frame-proof` | Evaluate render frame proof for observed rendering metrics. |
| `render-pass-report-kit` | `nexusengine/domains/render/diagnostics/render-pass-report` | Evaluate render pass report for observed rendering metrics. |
| `render-shader-report-kit` | `nexusengine/domains/render/diagnostics/render-shader-report` | Evaluate render shader report for observed rendering metrics. |
| `render-memory-report-kit` | `nexusengine/domains/render/diagnostics/render-memory-report` | Evaluate render memory report for observed rendering metrics. |
| `render-performance-kit` | `nexusengine/domains/render/diagnostics/render-performance` | Evaluate render performance for observed rendering metrics. |
| `render-gpu-timing-kit` | `nexusengine/domains/render/diagnostics/render-gpu-timing` | Evaluate render gpu timing for observed rendering metrics. |
| `render-error-report-kit` | `nexusengine/domains/render/diagnostics/render-error-report` | Evaluate render error report for observed rendering metrics. |
| `render-debug-draw-kit` | `nexusengine/domains/render/diagnostics/render-debug-draw` | Evaluate render debug draw for observed rendering metrics. |
| `postprocess-graph-kit` | `nexusengine/domains/render/postprocess/postprocess-graph` | Evaluate postprocess graph for portable image processing. |
| `tone-map-kit` | `nexusengine/domains/render/postprocess/tone-map` | Evaluate tone map for portable image processing. |
| `color-grade-kit` | `nexusengine/domains/render/postprocess/color-grade` | Evaluate color grade for portable image processing. |
| `bloom-kit` | `nexusengine/domains/render/postprocess/bloom` | Evaluate bloom for portable image processing. |
| `ambient-occlusion-kit` | `nexusengine/domains/render/postprocess/ambient-occlusion` | Evaluate ambient occlusion for portable image processing. |
| `screen-space-reflection-kit` | `nexusengine/domains/render/postprocess/screen-space-reflection` | Evaluate screen space reflection for portable image processing. |
| `motion-blur-kit` | `nexusengine/domains/render/postprocess/motion-blur` | Evaluate motion blur for portable image processing. |
| `depth-of-field-kit` | `nexusengine/domains/render/postprocess/depth-of-field` | Evaluate depth of field for portable image processing. |
| `temporal-upscale-kit` | `nexusengine/domains/render/postprocess/temporal-upscale` | Evaluate temporal upscale for portable image processing. |
| `anti-aliasing-kit` | `nexusengine/domains/render/postprocess/anti-aliasing` | Evaluate anti aliasing for portable image processing. |
| `postprocess-debug-kit` | `nexusengine/domains/render/postprocess/postprocess-debug` | Evaluate postprocess debug for portable image processing. |
| `render-provider-registry-kit` | `nexusengine/domains/render/provider/render-provider-registry` | Evaluate render provider registry for render backend admission and selection. |
| `render-provider-selection-kit` | `nexusengine/domains/render/provider/render-provider-selection` | Evaluate render provider selection for render backend admission and selection. |
| `render-provider-capability-kit` | `nexusengine/domains/render/provider/render-provider-capability` | Evaluate render provider capability for render backend admission and selection. |
| `render-provider-health-kit` | `nexusengine/domains/render/provider/render-provider-health` | Evaluate render provider health for render backend admission and selection. |
| `render-provider-fallback-kit` | `nexusengine/domains/render/provider/render-provider-fallback` | Evaluate render provider fallback for render backend admission and selection. |
| `render-provider-version-kit` | `nexusengine/domains/render/provider/render-provider-version` | Evaluate render provider version for render backend admission and selection. |
| `render-provider-integrity-kit` | `nexusengine/domains/render/provider/render-provider-integrity` | Evaluate render provider integrity for render backend admission and selection. |
| `xr-render-device-kit` | `nexusengine/domains/render/xr/xr-render-device` | Evaluate xr render device for portable XR frame and swapchain contracts. |
| `xr-view-kit` | `nexusengine/domains/render/xr/xr-view` | Evaluate xr view for portable XR frame and swapchain contracts. |
| `xr-swapchain-kit` | `nexusengine/domains/render/xr/xr-swapchain` | Evaluate xr swapchain for portable XR frame and swapchain contracts. |
| `xr-frame-timing-kit` | `nexusengine/domains/render/xr/xr-frame-timing` | Evaluate xr frame timing for portable XR frame and swapchain contracts. |
| `xr-compositor-kit` | `nexusengine/domains/render/xr/xr-compositor` | Validate stereo frame submissions and compose ready XR swapchain images. |
| `xr-foveation-kit` | `nexusengine/domains/render/xr/xr-foveation` | Evaluate xr foveation for portable XR frame and swapchain contracts. |
| `xr-multiview-kit` | `nexusengine/domains/render/xr/xr-multiview` | Evaluate xr multiview for portable XR frame and swapchain contracts. |
| `render-visibility-query-kit` | `nexusengine/domains/render/visibility/render-visibility-query` | Union visible views for a bounded scene instance. |
| `frustum-culling-kit` | `nexusengine/domains/render/visibility/frustum-culling` | Test spheres and batches of axis-aligned boxes against clip planes. |
| `occlusion-culling-kit` | `nexusengine/domains/render/visibility/occlusion-culling` | Apply per-view occlusion evidence. |
| `portal-culling-kit` | `nexusengine/domains/render/visibility/portal-culling` | Traverse open directed portals. |
| `distance-culling-kit` | `nexusengine/domains/render/visibility/distance-culling` | Test distance to the nearest extent. |
| `layer-culling-kit` | `nexusengine/domains/render/visibility/layer-culling` | Intersect layer masks. |
| `lod-selection-kit` | `nexusengine/domains/render/visibility/lod-selection` | Select distance detail tier. |
| `impostor-selection-kit` | `nexusengine/domains/render/visibility/impostor-selection` | Choose a far-distance impostor. |
| `visibility-cache-kit` | `nexusengine/domains/render/visibility/visibility-cache` | Key visibility results by scene and view state. |
| `render-pass-kit` | `nexusengine/domains/render/pipeline/render-pass` | Normalize a render pass contract. |
| `render-graph-kit` | `nexusengine/domains/render/pipeline/render-graph` | Compile ordered passes and attachment bindings. |
| `render-graph-validation-kit` | `nexusengine/domains/render/pipeline/render-graph-validation` | Inspect dependencies and resource compatibility. |
| `render-attachment-kit` | `nexusengine/domains/render/pipeline/render-attachment` | Validate a typed render attachment. |
| `color-attachment-kit` | `nexusengine/domains/render/pipeline/color-attachment` | Validate a color target. |
| `depth-attachment-kit` | `nexusengine/domains/render/pipeline/depth-attachment` | Validate a depth target. |
| `stencil-attachment-kit` | `nexusengine/domains/render/pipeline/stencil-attachment` | Validate a stencil target. |
| `resolve-attachment-kit` | `nexusengine/domains/render/pipeline/resolve-attachment` | Validate multisample resolve compatibility. |
| `pipeline-state-kit` | `nexusengine/domains/render/pipeline/pipeline-state` | Assemble pipeline state. |
| `depth-state-kit` | `nexusengine/domains/render/pipeline/depth-state` | Validate depth comparison and write state. |
| `stencil-state-kit` | `nexusengine/domains/render/pipeline/stencil-state` | Validate stencil operations and reference. |
| `blend-state-kit` | `nexusengine/domains/render/pipeline/blend-state` | Normalize color blending policy. |
| `raster-state-kit` | `nexusengine/domains/render/pipeline/raster-state` | Validate raster face orientation. |
| `culling-state-kit` | `nexusengine/domains/render/pipeline/culling-state` | Select culled faces. |
| `polygon-offset-kit` | `nexusengine/domains/render/pipeline/polygon-offset` | Validate polygon depth bias. |
| `pipeline-cache-kit` | `nexusengine/domains/render/pipeline/pipeline-cache` | Key and deduplicate immutable pipeline states. |
| `render-layer-graph-kit` | `nexusengine/domains/render/pipeline` | Validate renderer-neutral render layers, dependencies, and pass ordering. |
| `render-batch-kit` | `nexusengine/domains/render/batch` | Own portable instance batch state, capacity, cell updates and flush records. |

## Lifecycle

- Duplicate install: Return the installed Render API without duplicate state or systems.
- Snapshot: Serialize Render state and descriptors.
- Reset: Restore the configured Render baseline.

## Public entry points

- Required tokens — `n:runtime`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../tests/core-domains/core-graphics-domain-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`render-domain-contract-kit`](contracts/kits/render-domain-contract-kit/index.js) | `createRenderDomainContractKit` from `nexusengine/domains/render/contract` | `n:runtime` |

If installation reports `n:runtime` missing, check the provider in [`n:runtime`](../runtime/README.md) before changing the consumer.

For a Sequence, inspect `effects.play` from `render-domain-contract-kit`. Match its ports before binding a step.

- Inputs — `target (object)`, `effect (object)`
- Optional inputs — None declared
- Outputs — `result (object)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

<a id="domain-render-execution"></a>

## Render Execution · `n:render:execution`

Own realization-family semantics for portable Render work.

[Render exercise](README.md#try-it)   ·   [All domains](../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:execution` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:render`
- Optional tokens — None declared
- Contract evidence — [core-gpu-shared-resource-smoke.mjs](../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:render`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — presentation meaning, shared physical device ownership, world generation.

| Domain | Responsibility |
| --- | --- |
| [`n:render:execution:gpu`](README.md#domain-render-execution-gpu) | Own semantics common to GPU-class rendering over Host GPU resources. |

<a id="domain-render-execution-gpu"></a>

## GPU Render Execution · `n:render:execution:gpu`

Own semantics common to GPU-class rendering over Host GPU resources.

Parent   [`n:render:execution`](README.md#domain-render-execution)   ·   [Render exercise](README.md#try-it)   ·   [All domains](../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:execution:gpu` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu`, `n:render:execution`
- Optional tokens — None declared
- Contract evidence — [core-gpu-shared-resource-smoke.mjs](../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

This address has no same-name package export. Follow [`n:render:execution`](README.md#domain-render-execution) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — compute dispatch, presentation authoring, shared GPU device ownership.
