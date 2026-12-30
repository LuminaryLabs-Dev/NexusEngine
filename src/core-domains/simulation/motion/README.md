<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Motion · `n:simulation:motion`

Own intent-to-motion descriptors, movement modes, trajectories, velocity state, movement policies, and deterministic pose solving.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:motion motion-contract-kit` from the checkout root. Look for `createMotionKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [core-motion-domain-smoke.mjs](../../../../tests/core-domains/core-motion-domain-smoke.mjs), [core-motion-kit-smoke.mjs](../../../../tests/core-kits/core-motion-kit-smoke.mjs)

Public entry   `nexusengine/domains/simulation/motion`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`motion-contract-kit`](kits/motion-kit/index.js) | `createMotionKit` from `nexusengine/domains/simulation/motion` | `n:simulation` |
| [`two-bone-ik-kit`](kits/two-bone-ik-kit/index.js) | `createTwoBoneIKKit` from `nexusengine/domains/simulation/motion/two-bone-ik` | None declared |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../README.md) before changing the consumer.

For a Sequence, inspect `motion.advanceRoutes` from `motion-contract-kit`. Match its ports before binding a step.

- Inputs — `routes (object)`, `players (object)`, `points (object)`, `speed (number)`, `dt (number)`, `commands (array)`
- Optional inputs — None declared
- Outputs — `routes (object)`, `commands (array)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — animation playback, input bindings, physics backend, rendered animation.

| Domain | Responsibility |
| --- | --- |
| [`n:simulation:motion:articulated`](articulated-motion-domain/README.md) | Own target poses, joint limits, articulation motion plans, and drive requests. |
| [`n:simulation:motion:locomotion`](locomotion/README.md) | Own deterministic action-to-motion intent and locomotion frame calculation. |
| [`n:simulation:motion:vehicle`](vehicle/README.md) | Own deterministic vehicle movement, boost, bounds, and impact frames. |
<!-- End generated domain guide. -->
