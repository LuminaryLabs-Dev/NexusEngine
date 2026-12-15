# Migrating To 0.0.4

`0.0.4` is a hard semantic cutover. Old paths and root symbols are removed in the same change as their replacements. There are no runtime forwarding exports.

## Import Strategy

Keep root imports for bootstrap and runtime contracts. Import Domain factories and atoms from generated semantic subpaths.

```js
import { createEngine } from "nexusengine";
import { createMotionKit } from "nexusengine/domains/simulation/motion";
import { createPhysicsKit } from "nexusengine/domains/simulation/physics";
```

Do not use `n:core-*`, `nexusengine/core-kits/*`, or private source paths.

## Runtime Paths

Use semantic paths such as `n:object`, `n:runtime:transaction`, and `n:material`. Immediate parent relationships are validated by manifests.

## Removed Implementations

Concrete hosts, renderers, shaders, platform storage, model mocks, speech
engines, authored sky presets, genre rules, and complete games moved outside
Core or became caller-owned data. Universal behavior from 26 removed modules is
restored through 27 corrected semantic atoms. The Restored Behavior Migration
appendix lists every old export, configuration change, snapshot change, event
change, optional adapter, and proof.

## Physics Name Collision

The historical `createPhysicsKit` from `src/world-physics-kit.js` and the
current provider-neutral `createPhysicsKit` do not provide the same behavior.
Migrate the historical behavior to `createWorldContactKit` plus
`createSoftRespawnKit`. Use the current factory only for Physics contracts and
providers. There is no alias or legacy snapshot coercion between them.

## Consumer Migration Order

1. Replace old imports with generated semantic package subpaths.
2. Replace old runtime paths with semantic paths.
3. Install explicit atoms that were formerly implicit defaults.
4. Move platform implementations into the host or an external Kit.
5. Replace compatibility aliases with the owning Domain API.
6. Run from a packed Engine artifact in a clean directory.

Consumer changes are intentionally separate from the Engine-local restoration
wave. A migration row marked `outside-restoration-wave` does not mean the Core
replacement is missing; it means the consumer has not yet been changed.

## Changelog Contract

The changelog and migration map explain replacements. They are not compatibility code. A removed symbol stays removed.

## Physics queries on the 0.0.5 development branch

Replace scene-specific hit tests with the public Physics APIs below.
Install Contracts, Body, Shape, Material, Collider and Detection first.
Append the Kits from `createPhysicsQueriesDomain()` or import one factory
from its path under `nexusengine/domains/physics/queries/`. Resolve provider
colliders to an array of unique string IDs, shapes and world poses before
calling `engine.n[apiName].query(scene, request)`. Queries are stateless.
Discard old hit caches when restoring a scene and query the new poses.

| Import suffix | API | Request | Result |
|---|---|---|---|
| raycast | physicsRaycast | origin, direction, maxDistance | First hit or null |
| multi-raycast | physicsMultiRaycast | Same as raycast | All hits |
| shapecast | physicsShapecast | Ray and sphere shape | First center hit or null |
| sweep-query | physicsSweepQuery | origin, end, sphere shape | First center hit or null |
| overlap-query | physicsOverlapQuery | shape, pose | IDs with Detection witnesses |
| point-query | physicsPointQuery | point | Containing solids |
| closest-point-query | physicsClosestPointQuery | point | Closest hit or null |
| distance-query | physicsDistanceQuery | point | Minimum distance or null |
| visibility-query | physicsVisibilityQuery | origin, end | True for clear segment |
| ground-query | physicsGroundQuery | origin, maxDistance | First hit down Y or null |
| query-filter | physicsQueryFilter | mask, exclude, includeSensors | Eligible colliders |

Pass filter fields under `request.filter` except for the filter itself.
Disabled colliders and sensors are excluded by default. Hits sort by
distance then ID. Overlaps and filtered colliders sort by ID. Distances
inside solids are zero. Give spheres a positive radius, boxes positive
halfExtents and capsules a positive radius and halfHeight along local Y
excluding caps. Capsule contact depth describes a witness, not a solver
correction. Invalid shapes throw. For MCP discovery use `kits_list` with
domainId `physics-queries-domain`, then `kit_explain` with the Kit ID.
