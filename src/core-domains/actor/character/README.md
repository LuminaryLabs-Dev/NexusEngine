<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Actor Character · `n:actor:character`

Own active embodied character identity and neutral runtime bindings.

[Actor exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:actor:character character-registry-kit` from the checkout root. Look for `createCharacterKit` and its public entry.

- Required tokens — `n:actor`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs), [core-creature-character-player-smoke.mjs](../../../../tests/core-domains/core-creature-character-player-smoke.mjs)

Public entry   `nexusengine/domains/actor/character`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`character-registry-kit`](kits/character-kit/index.js) | `createCharacterKit` from `nexusengine/domains/actor/character` | `n:actor`, `n:actor:creature` |

If installation reports `n:actor` missing, check the provider in [`n:actor`](../README.md) before changing the consumer.

For a Sequence, inspect `character.create` from `character-registry-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — AI planning, dialogue content, player authority, rendering.
<!-- End generated domain guide. -->
