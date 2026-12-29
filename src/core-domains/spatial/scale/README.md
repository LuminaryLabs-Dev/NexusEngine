<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Spatial Scale · `n:spatial:scale`

Own subject scale, scale anchors, proximity bands, and deterministic scale queries.

[Spatial exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:spatial:scale spatial-scale-kit` from the checkout root. Look for `createSpatialScaleKit` and its public entry.

- Required tokens — `n:spatial`
- Optional tokens — None declared
- Contract evidence — [spatial-scale-restoration.mjs](../tests/spatial-scale-restoration.mjs)

Public entry   `nexusengine/domains/spatial/scale`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`spatial-scale-kit`](kits/spatial-scale-kit/index.js) | `createSpatialScaleKit` from `nexusengine/domains/spatial/scale` | `n:spatial` |

If installation reports `n:spatial` missing, check the provider in [`n:spatial`](../README.md) before changing the consumer.

For a Sequence, inspect `spatialScale.nearestAnchor` from `spatial-scale-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `point (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored world progression, camera policy, render scaling.
<!-- End generated domain guide. -->
