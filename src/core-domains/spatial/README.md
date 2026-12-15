# Spatial Domain

This file is generated from the Domain manifest. Do not edit it directly.

- Path: `n:spatial`
- Status: `stable-candidate`
- Registry SHA-256: `3f7856055584eb200e04ffb0783372387d41c835e79c9b7c033ead1bbf48f698`
- Public entry: `nexusengine/domains/spatial`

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
| `n:spatial:scale` | Own subject scale, scale anchors, proximity bands, and deterministic scale queries. |
| `n:spatial:noise` | Seeded lattice, simplex and cellular noise. |
| `n:spatial:fractal` | Weighted multiscale scalar compositions. |
| `n:spatial:distance` | Classified distance primitives and constructive operations. |
| `n:spatial:distortion` | Coordinate mappings and domain deformation. |
| `n:spatial:field` | Scalar and vector fields and differential operators. |
| `n:spatial:sampling` | Bounded point, grid, volume and stream sampling. |
| `n:spatial:layout` | Own optional layout descriptions and deterministic placement of existing items in screen or world coordinate spaces. |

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
