<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Navigation Pathfinding · `n:world:navigation:pathfinding`

Own deterministic path requests, A* resolution, results, and graph adapters.

Parent   [`n:world:navigation`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:navigation:pathfinding pathfinding-kit` from the checkout root. Look for `createPathfindingKit` and its public entry.

- Required tokens — `navigation:navmesh`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/navigation/pathfinding`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`pathfinding-kit`](kits/pathfinding-kit/index.js) | `createPathfindingKit` from `nexusengine/domains/world/navigation/pathfinding` | `navigation:navmesh` |

If installation reports `navigation:navmesh` missing, check the provider in [`n:world:navigation:navmesh`](../navmesh/README.md) before changing the consumer.

For a Sequence, inspect `pathfinding.lastPath` from `pathfinding-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — agent locomotion, authored objectives, graph generation.
<!-- End generated domain guide. -->
