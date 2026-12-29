# Spatial Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:spatial`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/spatial`

## Try it

Arrange three cards around the centre of a changing viewport.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/spatial-layout.mjs).

```bash
node src/core-domains/spatial/tests/spatial-layout.mjs
```

Resolve the `cards` row with a scale of 2 and a viewport starting at X = 10. Compare widths 200 and 300, then resolve the original context again.

**Expected result**   At width 200 the X positions are 40, 90 and 140. At width 300 the first moves to 90. Returning to the first context restores the original placements.

**If it fails**   Check the viewport origin, anchor and scale. If a card moves twice as far as expected, check whether the caller scaled the returned placement again.

Continue to [`n:presentation:output`](../presentation/output/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own renderer-neutral transforms, coordinate spaces, bounds, zones, distance queries, and deterministic spatial math.

## Owns

- bounds
- coordinate spaces
- distance queries
- spatial math
- transforms
- zones

## Does Not Own

- camera policy
- physics resolution
- renderer coordinates
- world generation

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:spatial:scale`](scale/README.md) | Own subject scale, scale anchors, proximity bands, and deterministic scale queries. |
| [`n:spatial:noise`](noise/README.md) | Seeded lattice, simplex and cellular noise. |
| [`n:spatial:fractal`](fractal/README.md) | Weighted multiscale scalar compositions. |
| [`n:spatial:distance`](distance/README.md) | Classified distance primitives and constructive operations. |
| [`n:spatial:distortion`](distortion/README.md) | Coordinate mappings and domain deformation. |
| [`n:spatial:field`](field/README.md) | Scalar and vector fields and differential operators. |
| [`n:spatial:sampling`](sampling/README.md) | Bounded point, grid, volume and stream sampling. |
| [`n:spatial:layout`](layout/README.md) | Own optional layout descriptions and deterministic placement of existing items in screen or world coordinate spaces. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `spatial-contract-kit` | `nexusengine/domains/spatial/contracts` | Describe transforms, bounds, zones, spaces, and spatial query requests. |
| `spatial-angle-math-kit` | `nexusengine/domains/spatial/angle-math` | Normalize, compare, and interpolate angular values. |
| `spatial-vector-math-kit` | `nexusengine/domains/spatial/vector-math` | Create and operate on renderer-neutral vector values. |
| `spatial-transform-math-kit` | `nexusengine/domains/spatial/transform-math` | Calculate deterministic transforms, bases, interpolation, and planar projections. |
| `spatial-quaternion-math-kit` | `nexusengine/domains/spatial/quaternion-math` | Create, compose, normalize, rotate, and interpolate quaternions. |
| `spatial-scale-kit` | `nexusengine/domains/spatial/scale` | Manage deterministic subject scale, scale anchors, proximity bands, and scale transitions. |
| `spatial-noise-kit` | `nexusengine/domains/spatial/noise` | Seeded lattice, simplex and cellular noise. |
| `spatial-fractal-kit` | `nexusengine/domains/spatial/fractal` | Weighted multiscale scalar compositions. |
| `spatial-distance-kit` | `nexusengine/domains/spatial/distance` | Classified distance primitives and constructive operations. |
| `spatial-distortion-kit` | `nexusengine/domains/spatial/distortion` | Coordinate mappings and domain deformation. |
| `spatial-field-kit` | `nexusengine/domains/spatial/field` | Scalar and vector fields and differential operators. |
| `spatial-sampling-kit` | `nexusengine/domains/spatial/sampling` | Bounded point, grid, volume and stream sampling. |
| `spatial-layout-kit` | `nexusengine/domains/spatial/layout` | Store validated arrangement descriptions and resolve explicit, row, column and grid placements without moving scene objects. |

## Lifecycle

- Duplicate install: Return the installed Spatial API without duplicate state or systems.
- Snapshot: Serialize Spatial state and descriptors.
- Reset: Restore the configured Spatial baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../tests/core-domain-kits-smoke.mjs), [core-utility-articulation-smoke.mjs](../../../tests/core-kits/core-utility-articulation-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`spatial-contract-kit`](kits/spatial-kit/index.js) | `createSpatialKit` from `nexusengine/domains/spatial/contracts` | None declared |
| [`spatial-angle-math-kit`](kits/angle-math-kit.js) | `createAngleMathKit` from `nexusengine/domains/spatial/angle-math` | None declared |
| [`spatial-vector-math-kit`](kits/vector-math-kit.js) | `createVectorMathKit` from `nexusengine/domains/spatial/vector-math` | None declared |
| [`spatial-transform-math-kit`](kits/transform-math-kit.js) | `createTransformMathKit` from `nexusengine/domains/spatial/transform-math` | None declared |
| [`spatial-quaternion-math-kit`](kits/quaternion-math-kit.js) | `createQuaternionMathKit` from `nexusengine/domains/spatial/quaternion-math` | None declared |

For a Sequence, inspect `spatial.descriptorRevision` from `spatial-contract-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
