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
Targets support spheres and oriented boxes. Unsupported shapes throw.
