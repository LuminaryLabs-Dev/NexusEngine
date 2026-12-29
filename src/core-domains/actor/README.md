# Actor Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:actor`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/actor`

## Try it

Keep a player's identity when their character changes pose or respawns.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-creature-character-player-smoke.mjs).

```bash
node tests/core-domains/core-creature-character-player-smoke.mjs
```

Follow `n.creature.register`, `n.character.create` and `n.player.register` in order. Look up `player-1` with `getControlledCharacter` and try removing the character while the player controls it.

**Expected result**   The lookup returns the character and the creature it references. Registering the same record twice keeps its ID. Removing a possessed character fails.

**If it fails**   Check the character's `creatureId` and the player's `characterId` separately. A pose ID cannot identify the character that owns it.

Continue to [`n:interaction:input`](../interaction/input/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own neutral embodied actor identity and shared actor references.

## Owns

- actor identity
- actor lifecycle contracts
- embodiment references

## Does Not Own

- AI decisions
- game factions
- player input
- rendering

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:actor:creature`](creature/README.md) | Own neutral creature embodiment definitions and references. |
| [`n:actor:character`](character/README.md) | Own active embodied character identity and neutral runtime bindings. |
| [`n:actor:player`](player/README.md) | Own neutral player identity, possession, control authority, and spawn generations. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `actor-registry-kit` | `nexusengine/domains/actor/registry` | Own neutral actor identities and embodiment references. |
| `creature-registry-kit` | `nexusengine/domains/actor/creature` | Register and resolve neutral creature embodiment definitions. |
| `character-registry-kit` | `nexusengine/domains/actor/character` | Register and resolve active embodied character descriptors. |
| `player-authority-kit` | `nexusengine/domains/actor/player` | Track player identity, possession, control authority, and spawn generations. |

## Lifecycle

- Duplicate install: Return the installed Actor API without duplicate state or systems.
- Snapshot: Serialize Actor state and descriptors.
- Reset: Restore the configured Actor baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../tests/core-domain-kits-smoke.mjs), [core-creature-character-player-smoke.mjs](../../../tests/core-domains/core-creature-character-player-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`actor-registry-kit`](kits/actor-registry-kit/index.js) | `createActorRegistryKit` from `nexusengine/domains/actor/registry` | None declared |

For a Sequence, inspect `actor.get` from `actor-registry-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
