# Camera Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:camera`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/camera`

## Try it

Fit two eye views into a surface with an odd width without dropping a column.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-camera-frame.mjs).

```bash
node tests/core-domains/core-camera-frame.mjs
```

Follow `buildCameraFrame` for a side-by-side viewport 801 pixels wide. Compare the left and right rectangles and inspect the frame produced with `reset` enabled.

**Expected result**   The left view uses 400 pixels. The right begins at 400 and uses 401. The reset frame has no prior reprojection data.

**If it fails**   If a seam appears, compare the two viewport bounds before changing the projection. Rounding both half-widths independently can lose or duplicate a pixel.

Continue to [`n:presentation:output`](../presentation/output/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own camera targets, smoothing, framing, views, projections and portable camera execution records.

## Owns

- Own camera targets, smoothing, framing, views, projections and portable camera execution records.

## Does Not Own

- application presets
- provider handles
- renderer execution

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:camera:third-person`](third-person/README.md) | Own renderer-neutral third-person camera follow descriptors. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `camera-descriptor-kit` | `nexusengine/domains/camera/control` | Manage camera targets, modes, smoothing, and renderer-neutral camera policy. |
| `camera-framing-kit` | `nexusengine/domains/camera/framing` | Calculate perspective and orthographic subject framing for a viewport. |
| `camera-control-math-kit` | `nexusengine/domains/camera/control-math` | Calculate camera-relative yaw, orbit limits, and root handoff state. |
| `third-person-camera-kit` | `nexusengine/domains/camera/third-person` | Produce deterministic renderer-neutral third-person camera descriptors from public Character and Motion bindings. |
| `camera-world-occlusion-adapter-kit` | `nexusengine/domains/camera/adapters/camera-world-occlusion` | Constrain Third-Person Camera descriptors with public terrain and physics query results without owning camera or world state. |
| `camera-binding-kit` | `nexusengine/domains/camera/execution/camera-binding` | Own portable camera binding semantics and deterministic state. |
| `camera-jitter-kit` | `nexusengine/domains/camera/execution/camera-jitter` | Own portable camera jitter semantics and deterministic state. |
| `camera-projection-kit` | `nexusengine/domains/camera/execution/camera-projection` | Own portable camera projection semantics and deterministic state. |
| `camera-reprojection-kit` | `nexusengine/domains/camera/execution/camera-reprojection` | Own portable camera reprojection semantics and deterministic state. |
| `camera-view-kit` | `nexusengine/domains/camera/execution/camera-view` | Own portable camera view semantics and deterministic state. |
| `camera-viewport-kit` | `nexusengine/domains/camera/execution/camera-viewport` | Own portable camera viewport semantics and deterministic state. |
| `multiview-camera-kit` | `nexusengine/domains/camera/execution/multiview-camera` | Own portable multiview camera semantics and deterministic state. |
| `stereo-camera-kit` | `nexusengine/domains/camera/execution/stereo-camera` | Own portable stereo camera semantics and deterministic state. |

## Lifecycle

- Duplicate install: Return the installed Camera API without duplicate state or systems.
- Snapshot: Serialize Camera state and descriptors.
- Reset: Restore the configured Camera baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../tests/core-domains/core-graphics-domain-smoke.mjs), [core-graphics-kit-smoke.mjs](../../../tests/core-kits/core-graphics-kit-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`camera-descriptor-kit`](kits/camera-kit/index.js) | `createCameraKit` from `nexusengine/domains/camera/control` | None declared |
| [`camera-framing-kit`](kits/framing-kit/index.js) | `createCameraFramingKit` from `nexusengine/domains/camera/framing` | `n:presentation:output` |
| [`camera-control-math-kit`](kits/camera-control-kit.js) | `createCameraControlMathKit` from `nexusengine/domains/camera/control-math` | None declared |
| [`camera-binding-kit`](execution/kits/camera-binding-kit/index.js) | `createCameraBindingKit` from `nexusengine/domains/camera/execution/camera-binding` | `n:render`, `render:provider-contract` |
| [`camera-jitter-kit`](execution/kits/camera-jitter-kit/index.js) | `createCameraJitterKit` from `nexusengine/domains/camera/execution/camera-jitter` | `n:render`, `render:provider-contract` |
| [`camera-projection-kit`](execution/kits/camera-projection-kit/index.js) | `createCameraProjectionKit` from `nexusengine/domains/camera/execution/camera-projection` | `n:render`, `render:provider-contract` |
| [`camera-reprojection-kit`](execution/kits/camera-reprojection-kit/index.js) | `createCameraReprojectionKit` from `nexusengine/domains/camera/execution/camera-reprojection` | `n:render`, `render:provider-contract` |
| [`camera-view-kit`](execution/kits/camera-view-kit/index.js) | `createCameraViewKit` from `nexusengine/domains/camera/execution/camera-view` | `n:render`, `render:provider-contract` |
| [`camera-viewport-kit`](execution/kits/camera-viewport-kit/index.js) | `createCameraViewportKit` from `nexusengine/domains/camera/execution/camera-viewport` | `n:render`, `render:provider-contract` |
| [`multiview-camera-kit`](execution/kits/multiview-camera-kit/index.js) | `createMultiviewCameraKit` from `nexusengine/domains/camera/execution/multiview-camera` | `n:render`, `render:provider-contract` |
| [`stereo-camera-kit`](execution/kits/stereo-camera-kit/index.js) | `createStereoCameraKit` from `nexusengine/domains/camera/execution/stereo-camera` | `n:render`, `render:provider-contract` |

If installation reports `n:presentation:output` missing, check the provider in [`n:presentation:output`](../presentation/output/README.md) before changing the consumer.

For a Sequence, inspect `camera.getDescriptors` from `camera-descriptor-kit`. Match its ports before binding a step.

- Inputs — `type (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
