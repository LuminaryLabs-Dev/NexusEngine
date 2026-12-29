<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Actor Creature · `n:actor:creature`

Own neutral creature embodiment definitions and references.

[Actor exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:actor:creature creature-registry-kit` from the checkout root. Look for `createCreatureKit` and its public entry.

- Required tokens — `n:actor`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs), [core-creature-character-player-smoke.mjs](../../../../tests/core-domains/core-creature-character-player-smoke.mjs)

Public entry   `nexusengine/domains/actor/creature`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`creature-registry-kit`](kits/creature-kit/index.js) | `createCreatureKit` from `nexusengine/domains/actor/creature` | `n:actor` |

If installation reports `n:actor` missing, check the provider in [`n:actor`](../README.md) before changing the consumer.

For a Sequence, inspect `creature.get` from `creature-registry-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — AI policy, game species lore, rendering.
<!-- End generated domain guide. -->
