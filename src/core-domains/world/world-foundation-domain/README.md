<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Foundation · `n:world:foundation`

Own deterministic foundation contributions, composition, sampling, and cell resolution.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:foundation world-foundation-kit` from the checkout root. Look for `createWorldFoundationDomain` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [world-foundation-domain-smoke.mjs](../../../../tests/core-domains/world-foundation-domain-smoke.mjs), [core-world-domain.mjs](../../../../tests/core-world-domain.mjs)

Public entry   `nexusengine/domains/world/foundation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`world-foundation-kit`](world-foundation-domain.js) | `createWorldFoundationDomain` from `nexusengine/domains/world/foundation` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `worldFoundation.getContributions` from `world-foundation-kit`. Match its ports before binding a step.

- Inputs — `cellId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — biome content, rendering, terrain mesh generation.
<!-- End generated domain guide. -->
