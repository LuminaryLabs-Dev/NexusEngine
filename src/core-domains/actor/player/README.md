<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Actor Player · `n:actor:player`

Own neutral player identity, possession, control authority, and spawn generations.

[Actor exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:actor:player player-authority-kit` from the checkout root. Look for `createPlayerKit` and its public entry.

- Required tokens — `n:actor:character`
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../../tests/core-domain-kits-smoke.mjs), [core-creature-character-player-smoke.mjs](../../../../tests/core-domains/core-creature-character-player-smoke.mjs)

Public entry   `nexusengine/domains/actor/player`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`player-authority-kit`](kits/player-kit/index.js) | `createPlayerKit` from `nexusengine/domains/actor/player` | `n:actor:character` |

If installation reports `n:actor:character` missing, check the provider in [`n:actor:character`](../character/README.md) before changing the consumer.

For a Sequence, inspect `player.disableControl` from `player-authority-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — avatar rendering, game account service, input bindings.
<!-- End generated domain guide. -->
