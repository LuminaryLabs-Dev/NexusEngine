<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Soft Respawn · `n:simulation:recovery:soft-respawn`

Own exact-once portable subject recovery records.

Parent   [`n:simulation:recovery`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:recovery:soft-respawn soft-respawn-kit` from the checkout root. Look for `createSoftRespawnKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-motion-behaviors.mjs](../../tests/restored-motion-behaviors.mjs)

Public entry   `nexusengine/domains/simulation/recovery/soft-respawn`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`soft-respawn-kit`](kits/soft-respawn-kit/index.js) | `createSoftRespawnKit` from `nexusengine/domains/simulation/recovery/soft-respawn` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `softRespawn.getSubject` from `soft-respawn-kit`. Match its ports before binding a step.

- Inputs — `subjectId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game checkpoint policy, teleport rendering, world contact.
<!-- End generated domain guide. -->
