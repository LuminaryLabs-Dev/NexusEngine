<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Action Locomotion · `n:simulation:motion:locomotion`

Own deterministic action-to-motion intent and locomotion frame calculation.

Parent   [`n:simulation:motion`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:motion:locomotion action-locomotion-kit` from the checkout root. Look for `createActionLocomotionKit` and its public entry.

- Required tokens — `n:simulation:motion`
- Optional tokens — None declared
- Contract evidence — [restored-motion-behaviors.mjs](../../tests/restored-motion-behaviors.mjs)

Public entry   `nexusengine/domains/simulation/motion/locomotion`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`action-locomotion-kit`](kits/action-locomotion-kit/index.js) | `createActionLocomotionKit` from `nexusengine/domains/simulation/motion/locomotion` | `n:simulation:motion` |
| [`locomotion-contact-response-adapter-kit`](../../adapters/locomotion-contact-response-adapter-kit/index.js) | `createLocomotionContactResponseAdapterKit` from `nexusengine/domains/simulation/adapters/locomotion-contact-response` | `motion:locomotion-intent`, `physics:world-contact` |

If installation reports `n:simulation:motion` missing, check the provider in [`n:simulation:motion`](../README.md) before changing the consumer.

For a Sequence, inspect `actionLocomotion.getFrame` from `action-locomotion-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — camera control, input binding, physics contact resolution, soft respawn.
<!-- End generated domain guide. -->
