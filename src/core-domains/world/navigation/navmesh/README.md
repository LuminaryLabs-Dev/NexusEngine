<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Navigation NavMesh · `n:world:navigation:navmesh`

Own deterministic 2D navigation cells, portals, and 3D waypoint graphs derived from walkability.

Parent   [`n:world:navigation`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:navigation:navmesh navmesh-kit` from the checkout root. Look for `createNavMeshKit` and its public entry.

- Required tokens — `navigation:walkability-source`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/navigation/navmesh`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`navmesh-kit`](kits/navmesh-kit/index.js) | `createNavMeshKit` from `nexusengine/domains/world/navigation/navmesh` | `navigation:walkability-source` |

If installation reports `navigation:walkability-source` missing, check the provider in [`n:world:generation`](../../generation/README.md) before changing the consumer.

For a Sequence, inspect `navmesh.getGraph` from `navmesh-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — agent motion, authored maps, path search.
<!-- End generated domain guide. -->
