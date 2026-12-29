<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Spatial Field · `n:spatial:field`

Scalar and vector fields and differential operators.

[Spatial exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:spatial:field spatial-field-kit` from the checkout root. Look for `createSpatialFieldKit` and its public entry.

- Required tokens — `n:spatial`
- Optional tokens — None declared
- Contract evidence — [procedural.mjs](../tests/procedural.mjs)

Public entry   `nexusengine/domains/spatial/field`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`spatial-field-kit`](kits/field-kit/index.js) | `createSpatialFieldKit` from `nexusengine/domains/spatial/field` | `n:spatial` |

If installation reports `n:spatial` missing, check the provider in [`n:spatial`](../README.md) before changing the consumer.

For a Sequence, inspect `spatialField.combine` from `spatial-field-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — asset production, renderer execution.
<!-- End generated domain guide. -->
