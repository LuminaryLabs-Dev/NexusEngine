<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation Sky · `n:presentation:sky`

Own generic sky, atmosphere, cloud, horizon, and celestial descriptors.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:sky sky-descriptor-kit` from the checkout root. Look for `createSkyDescriptorKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-skybox-kit-smoke.mjs](../../../../tests/core-kits/core-skybox-kit-smoke.mjs)

Public entry   `nexusengine/domains/presentation/sky`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`sky-descriptor-kit`](kits/sky-kit/index.js) | `createSkyDescriptorKit` from `nexusengine/domains/presentation/sky` | `n:presentation` |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

For a Sequence, inspect `sky.compose` from `sky-descriptor-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `parts (data)`, `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored sky presets, shader implementation, weather simulation.
<!-- End generated domain guide. -->
