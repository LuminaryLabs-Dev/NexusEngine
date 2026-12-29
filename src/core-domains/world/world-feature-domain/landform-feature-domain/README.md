<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Landform Feature · `n:world:feature:landform`

Own semantic elevation and landform feature descriptors.

Parent   [`n:world:feature`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:feature:landform landform-feature-kit` from the checkout root. Look for `createLandformFeatureDomain` and its public entry.

- Required tokens — `n:world:feature`
- Optional tokens — None declared
- Contract evidence — [landform-feature-domain-smoke.mjs](../../../../../tests/core-domains/landform-feature-domain-smoke.mjs)

Public entry   `nexusengine/domains/world/feature/landform`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`landform-feature-kit`](landform-feature-domain.js) | `createLandformFeatureDomain` from `nexusengine/domains/world/feature/landform` | `n:world:feature` |

If installation reports `n:world:feature` missing, check the provider in [`n:world:feature`](../README.md) before changing the consumer.

For a Sequence, inspect `landformFeature.createMountainDefinition` from `landform-feature-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored geography, renderer materials, terrain meshing.
<!-- End generated domain guide. -->
