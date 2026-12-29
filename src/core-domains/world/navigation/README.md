<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Navigation · `n:world:navigation`

Own renderer-neutral navigation graphs, path queries, route fields, and landmark guidance.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:navigation` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/navigation`

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — agent locomotion, authored routes, navigation rendering, physics resolution.

| Domain | Responsibility |
| --- | --- |
| [`n:world:navigation:navmesh`](navmesh/README.md) | Own deterministic 2D navigation cells, portals, and 3D waypoint graphs derived from walkability. |
| [`n:world:navigation:pathfinding`](pathfinding/README.md) | Own deterministic path requests, A* resolution, results, and graph adapters. |
| [`n:world:navigation:route-field`](route-field/README.md) | Own generic route marker and corridor descriptors plus deterministic proximity queries. |
| [`n:world:navigation:landmark-guidance`](landmark-guidance/README.md) | Own reusable landmark discovery, reach, completion, priority, and proximity state. |
<!-- End generated domain guide. -->
