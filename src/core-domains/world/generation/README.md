<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Generation · `n:world:generation`

Own seeded regions, terrain-aware placement sites, corridors, connected graphs, and walkability generation.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:generation procedural-generation-kit` from the checkout root. Look for `createProceduralGenerationKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/generation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`procedural-generation-kit`](kits/procedural-generation-kit/index.js) | `createProceduralGenerationKit` from `nexusengine/domains/world/generation` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `proceduralGeneration.getGeneratedSnapshot` from `procedural-generation-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored levels, game objectives, render descriptors.
<!-- End generated domain guide. -->
