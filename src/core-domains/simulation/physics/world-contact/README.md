<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Contact · `n:simulation:physics:world-contact`

Own portable world-contact resolution and correction records.

Parent   [`n:simulation:physics`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:physics:world-contact world-contact-kit` from the checkout root. Look for `createWorldContactKit` and its public entry.

- Required tokens — `n:simulation:physics`
- Optional tokens — None declared
- Contract evidence — [restored-motion-behaviors.mjs](../../tests/restored-motion-behaviors.mjs)

Public entry   `nexusengine/domains/simulation/physics/world-contact`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`world-contact-kit`](kits/world-contact-kit/index.js) | `createWorldContactKit` from `nexusengine/domains/simulation/physics/world-contact` | `n:simulation:physics` |

If installation reports `n:simulation:physics` missing, check the provider in [`n:simulation:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physics.impact` from `world-contact-kit`. Match its ports before binding a step.

- Inputs — `position (vector3)`
- Optional inputs — `force (number)`, `distance (number)`, `energy (number)`, `mass (number)`, `velocity (vector3)`, `radius (number)`, `normal (vector3)`
- Outputs — `position (vector3)`, `velocity (vector3)`, `energy (number)`, `region (object)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — locomotion intent, physics backend, soft respawn, terrain rendering.
<!-- End generated domain guide. -->
