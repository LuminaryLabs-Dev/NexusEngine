<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Spatial Distortion · `n:spatial:distortion`

Coordinate mappings and domain deformation.

[Spatial exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:spatial:distortion spatial-distortion-kit` from the checkout root. Look for `createSpatialDistortionKit` and its public entry.

- Required tokens — `n:spatial`
- Optional tokens — None declared
- Contract evidence — [procedural.mjs](../tests/procedural.mjs)

Public entry   `nexusengine/domains/spatial/distortion`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`spatial-distortion-kit`](kits/distortion-kit/index.js) | `createSpatialDistortionKit` from `nexusengine/domains/spatial/distortion` | `n:spatial` |

If installation reports `n:spatial` missing, check the provider in [`n:spatial`](../README.md) before changing the consumer.

For a Sequence, inspect `spatialDistortion.bend` from `spatial-distortion-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — asset production, renderer execution.
<!-- End generated domain guide. -->
