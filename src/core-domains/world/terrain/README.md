<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Terrain · `n:world:terrain`

Own deterministic terrain layer evaluation, sampling, cell preparation, streaming state, and portable cell evidence.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:terrain terrain-kit` from the checkout root. Look for `createTerrainKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/terrain`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`terrain-kit`](kits/terrain-kit/index.js) | `createTerrainKit` from `nexusengine/domains/world/terrain` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `terrain.getCell` from `terrain-kit`. Match its ports before binding a step.

- Inputs — `cellId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored presets, camera volumes, game routes, terrain rendering.
<!-- End generated domain guide. -->
