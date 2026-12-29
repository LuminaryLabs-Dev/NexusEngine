<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Spatial Noise · `n:spatial:noise`

Seeded lattice, simplex and cellular noise.

[Spatial exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:spatial:noise spatial-noise-kit` from the checkout root. Look for `createSpatialNoiseKit` and its public entry.

- Required tokens — `n:spatial`
- Optional tokens — None declared
- Contract evidence — [procedural.mjs](../tests/procedural.mjs)

Public entry   `nexusengine/domains/spatial/noise`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`spatial-noise-kit`](kits/noise-kit/index.js) | `createSpatialNoiseKit` from `nexusengine/domains/spatial/noise` | `n:spatial` |

If installation reports `n:spatial` missing, check the provider in [`n:spatial`](../README.md) before changing the consumer.

For a Sequence, inspect `spatialNoise.cellular` from `spatial-noise-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — asset production, renderer execution.
<!-- End generated domain guide. -->
