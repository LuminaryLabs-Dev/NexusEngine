<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Water Surface · `n:world:water-surface`

Own renderer-neutral water zones, currents, drag, depth, wave phase, hazards, and spatial queries.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:water-surface water-surface-kit` from the checkout root. Look for `createWaterSurfaceKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/water-surface`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`water-surface-kit`](kits/water-surface-kit/index.js) | `createWaterSurfaceKit` from `nexusengine/domains/world/water-surface` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `waterSurface.advance` from `water-surface-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored water presets, fluid solver, water rendering.
<!-- End generated domain guide. -->
