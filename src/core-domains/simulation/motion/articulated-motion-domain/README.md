<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Articulated Motion · `n:simulation:motion:articulated`

Own target poses, joint limits, articulation motion plans, and drive requests.

Parent   [`n:simulation:motion`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:motion:articulated articulated-motion-kit` from the checkout root. Look for `createArticulatedMotionDomain` and its public entry.

- Required tokens — `n:simulation:motion`
- Optional tokens — None declared
- Contract evidence — [core-motion-domain-smoke.mjs](../../../../../tests/core-domains/core-motion-domain-smoke.mjs), [core-motion-kit-smoke.mjs](../../../../../tests/core-kits/core-motion-kit-smoke.mjs)

Public entry   `nexusengine/domains/simulation/motion/articulated`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`articulated-motion-kit`](index.js) | `createArticulatedMotionDomain` from `nexusengine/domains/simulation/motion/articulated` | `n:simulation:motion` |

If installation reports `n:simulation:motion` missing, check the provider in [`n:simulation:motion`](../README.md) before changing the consumer.

For a Sequence, inspect `articulatedMotion.evaluatePose` from `articulated-motion-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `input (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — animation rendering, physics solving, rig assets.
<!-- End generated domain guide. -->
