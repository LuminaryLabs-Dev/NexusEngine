<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Navigation Route Field · `n:world:navigation:route-field`

Own generic route marker and corridor descriptors plus deterministic proximity queries.

Parent   [`n:world:navigation`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:navigation:route-field route-field-kit` from the checkout root. Look for `createRouteFieldKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/navigation/route-field`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`route-field-kit`](kits/route-field-kit/index.js) | `createRouteFieldKit` from `nexusengine/domains/world/navigation/route-field` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../../README.md) before changing the consumer.

For a Sequence, inspect `routeField.listCorridors` from `route-field-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — agent movement, authored routes, path search.
<!-- End generated domain guide. -->
