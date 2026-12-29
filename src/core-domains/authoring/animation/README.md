<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Animation · `n:authoring:animation`

Own animation authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:animation authoring-animation-service-kit` from the checkout root. Look for `createAuthoringAnimationServiceKit` and its public entry.

- Required tokens — `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`, `n:authoring:skin`
- Optional tokens — None declared
- Contract evidence — [core-authoring-surfaces-rig.mjs](../../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

Public entry   `nexusengine/domains/authoring/animation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-animation-service-kit`](kits/authoring-animation-service-kit/index.js) | `createAuthoringAnimationServiceKit` from `nexusengine/domains/authoring/animation` | `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`, `n:authoring:skin` |

If installation reports `n:authoring:mesh` missing, check the provider in [`n:authoring:mesh`](../mesh/README.md) before changing the consumer.

For a Sequence, inspect `animation.sample` from `authoring-animation-service-kit`. Match its ports before binding a step.

- Inputs — `clip (object)`, `time (number)`
- Optional inputs — None declared
- Outputs — `clip (object)`, `pose (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
