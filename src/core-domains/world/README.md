# World Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:world`
- Status: `stable-candidate`
- Registry SHA-256: `282a6b2fc87185a80b7a0ef95ded85a69525336867d999dd8badf9a8f8f3921d`
- Public entry: `nexusengine/domains/world`

## Try it

Find a route between two generated regions and retry the request safely.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/restored-world-behaviors.mjs).

```bash
node src/core-domains/world/tests/restored-world-behaviors.mjs
```

Take the first and last positions from the generated snapshot. Call `n.pathfinding.requestPath` in `navmesh2d` mode, repeat `path:1` unchanged, then reuse that ID with a different goal.

**Expected result**   The original request resolves. The retry returns the same receipt without changing the pathfinding snapshot. A changed destination under `path:1` is rejected.

**If it fails**   If a new route fails, confirm that both positions came from the same walkability snapshot. A changed destination needs a fresh operation ID.

Continue to [`n:world:navigation:pathfinding`](navigation/pathfinding/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own world identity, cells, partitions, surfaces, deterministic assembly, and world state receipts.

## Owns

- partition contracts
- surface contracts
- world assembly state
- world cells
- world identity

## Does Not Own

- authored maps
- game progression
- platform scene host
- terrain renderer

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:world:scene`](scene/README.md) | Own host-neutral scene identity, lifecycle, transition, binding descriptors, and scene snapshots. |
| [`n:world:weather`](weather/README.md) | Own weather conditions, tendencies, regions, layers, sampling, and deterministic evolution. |
| [`n:world:foundation`](world-foundation-domain/README.md) | Own deterministic foundation contributions, composition, sampling, and cell resolution. |
| [`n:world:feature`](world-feature-domain/README.md) | Own semantic world feature definitions, registries, lifecycle, queries, and composition. |
| [`n:world:feature:landform`](world-feature-domain/landform-feature-domain/README.md) | Own semantic elevation and landform feature descriptors. |
| [`n:world:feature:hydrology`](world-feature-domain/hydrology-feature-domain/README.md) | Own semantic watershed, water path, water body, and wetland feature descriptors. |
| [`n:world:feature:ecology`](world-feature-domain/ecology-feature-domain/README.md) | Own semantic biome, habitat, vegetation-region, and ecotone feature descriptors. |
| [`n:world:feature:settlement`](world-feature-domain/settlement-feature-domain/README.md) | Own semantic settlement, route, structure, and infrastructure feature descriptors. |
| [`n:world:feature:atmosphere`](world-feature-domain/atmosphere-feature-domain/README.md) | Own semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors. |
| [`n:world:navigation`](navigation/README.md) | Own renderer-neutral navigation graphs, path queries, route fields, and landmark guidance. |
| [`n:world:navigation:navmesh`](navigation/navmesh/README.md) | Own deterministic 2D navigation cells, portals, and 3D waypoint graphs derived from walkability. |
| [`n:world:navigation:pathfinding`](navigation/pathfinding/README.md) | Own deterministic path requests, A* resolution, results, and graph adapters. |
| [`n:world:navigation:route-field`](navigation/route-field/README.md) | Own generic route marker and corridor descriptors plus deterministic proximity queries. |
| [`n:world:navigation:landmark-guidance`](navigation/landmark-guidance/README.md) | Own reusable landmark discovery, reach, completion, priority, and proximity state. |
| [`n:world:generation`](generation/README.md) | Own seeded regions, terrain-aware placement sites, corridors, connected graphs, and walkability generation. |
| [`n:world:terrain`](terrain/README.md) | Own deterministic terrain layer evaluation, sampling, cell preparation, streaming state, and portable cell evidence. |
| [`n:world:water-surface`](water-surface/README.md) | Own renderer-neutral water zones, currents, drag, depth, wave phase, hazards, and spatial queries. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `world-state-kit` | `nexusengine/domains/world/runtime` | Manage world identity, cells, partitions, surfaces, and deterministic assembly state. |
| `scene-lifecycle-kit` | `nexusengine/domains/world/scene` | Manage host-neutral scene identity, lifecycle, transitions, bindings, and snapshots. |
| `weather-state-kit` | `nexusengine/domains/world/weather` | Manage deterministic weather conditions, tendencies, regions, and sampling. |
| `layered-weather-kit` | `nexusengine/domains/world/weather/layers` | Compose and evolve deterministic altitude-aware weather layers. |
| `world-foundation-kit` | `nexusengine/domains/world/foundation` | Compose deterministic world foundation definitions, contributions, sampling, and cell resolution. |
| `world-feature-kit` | `nexusengine/domains/world/feature` | Manage semantic world feature definitions, registry, lifecycle, queries, and composition. |
| `semantic-world-feature-kit` | `nexusengine/domains/world/feature/semantic` | Create one semantic world feature Domain Service Kit from a bounded feature specification. |
| `landform-feature-kit` | `nexusengine/domains/world/feature/landform` | Create semantic elevation and landform feature descriptors and lifecycle state. |
| `hydrology-feature-kit` | `nexusengine/domains/world/feature/hydrology` | Create semantic watershed, water path, water body, and wetland feature descriptors. |
| `ecology-feature-kit` | `nexusengine/domains/world/feature/ecology` | Create semantic biome, habitat, vegetation-region, and ecotone feature descriptors. |
| `settlement-feature-kit` | `nexusengine/domains/world/feature/settlement` | Create semantic settlement, route, structure, and infrastructure feature descriptors. |
| `atmosphere-feature-kit` | `nexusengine/domains/world/feature/atmosphere` | Create semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors. |
| `navmesh-kit` | `nexusengine/domains/world/navigation/navmesh` | Build deterministic 2D navigation meshes and portable 3D waypoint graphs from walkability. |
| `pathfinding-kit` | `nexusengine/domains/world/navigation/pathfinding` | Resolve deterministic A* path requests over portable grid and navigation graph adapters. |
| `route-field-kit` | `nexusengine/domains/world/navigation/route-field` | Manage reusable route marker and corridor descriptors plus pure proximity queries. |
| `landmark-guidance-kit` | `nexusengine/domains/world/navigation/landmark-guidance` | Manage deterministic landmark discovery, reach, completion, priority, and proximity state. |
| `procedural-generation-kit` | `nexusengine/domains/world/generation` | Generate deterministic regions, plots, vegetation sites, connected roads, shore access, and walkability from seeded configuration and terrain. |
| `terrain-kit` | `nexusengine/domains/world/terrain` | Evaluate deterministic terrain layers and manage portable sampled terrain cells without rendering ownership. |
| `water-surface-kit` | `nexusengine/domains/world/water-surface` | Manage renderer-neutral water zones, currents, drag, wave phase, hazards, and pure queries. |

## Lifecycle

- Duplicate install: Return the installed World API without duplicate state or systems.
- Snapshot: Serialize World state and descriptors.
- Reset: Restore the configured World baseline.

## Public entry points

- Required tokens — `n:spatial`
- Optional tokens — None declared
- Contract evidence — [world-foundation-domain-smoke.mjs](../../../tests/core-domains/world-foundation-domain-smoke.mjs), [core-world-domain.mjs](../../../tests/core-world-domain.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`world-state-kit`](world-domain.js) | `createWorldDomain` from `nexusengine/domains/world/runtime` | `n:spatial` |

If installation reports `n:spatial` missing, check the provider in [`n:spatial`](../spatial/README.md) before changing the consumer.

For a Sequence, inspect `world.getActiveCells` from `world-state-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
