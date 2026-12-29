<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Hazard Field · `n:simulation:hazard-field`

Own deterministic bounded hazard state, spawning, motion, and collision queries.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:hazard-field hazard-field-kit` from the checkout root. Look for `createHazardFieldKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-progression-pressure.mjs](../tests/restored-progression-pressure.mjs)

Public entry   `nexusengine/domains/simulation/hazard-field`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`hazard-field-kit`](kits/hazard-field-kit/index.js) | `createHazardFieldKit` from `nexusengine/domains/simulation/hazard-field` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../README.md) before changing the consumer.

For a Sequence, inspect `hazardField.advance` from `hazard-field-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game damage outcomes, physics backend, renderer effects.
<!-- End generated domain guide. -->
