# Physics queries

Install `createPhysicsQueriesDomain()` after Detection. Call each installed
API's `query(scene, request)` with a snapshot of colliders containing unique
string IDs, resolved shapes and world poses. Optional collider fields are
`enabled`, `filter` and `sensor`. Scene inputs remain unchanged.

The query filter takes `{mask, exclude, includeSensors}` directly. Other
operations take the same object in `request.filter`. The default includes
all layers and excludes disabled colliders and sensors. A supplied collision
mask selects target layers. Results sort by distance, then collider ID.
Point and closest-point operations use distance to the closed solid.

Rays take origin, direction and finite maxDistance. Ground uses negative Y.
Shapecast additionally takes a sphere. Sweep and visibility take origin and
end. Hits include the traveling center at impact, with zero distance for
initial contact. Zero-length segments test containment. Single hits and
nearest distances return null on a miss. Multi-raycast and point queries
return arrays. Overlap returns IDs with Detection results in ID order.
Targets support spheres, oriented boxes and oriented capsules. Unsupported shapes throw.

Use positive radii and box half extents. A capsule has a positive radius
and halfHeight measured from its center to either end of the local Y
segment, before adding the rounded caps. Rotation uses XYZW quaternions.
Capsule overlaps report the Detection contact of an intersecting pair of
witness shapes. Use the solver for physical separation, since witness
depth is not the minimum translation of the whole capsule. Only spheres
are supported as moving volumes in shapecast and sweep.

For migration and the public operation list see the Physics queries
section of the migration chapter. No world, renderer or native provider
is required to read these snapshots.

Use optional `surface: true` on casts to include a world-space outward unit
`normal`, target `surfacePoint` and `initialContact` (zero travel). The original
`point` remains the probe center. Inside a box the nearest face wins, with
XYZ tie order. On a capsule axis or sphere center local +X breaks ties.
The public queries entry also exposes groundQuery, multiRaycast, sweepQuery
and visibilityQuery for stateless callers with the same scene and request.
