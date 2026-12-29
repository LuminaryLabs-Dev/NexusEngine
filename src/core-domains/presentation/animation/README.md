<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Presentation Animation · `n:presentation:animation`

Own animation, pose, blend, rig, and timeline descriptors.

[Presentation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:presentation:animation animation-descriptor-kit` from the checkout root. Look for `createAnimationKit` and its public entry.

- Required tokens — `n:presentation`
- Optional tokens — None declared
- Contract evidence — [core-utility-articulation-smoke.mjs](../../../../tests/core-kits/core-utility-articulation-smoke.mjs)

Public entry   `nexusengine/domains/presentation/animation`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`animation-descriptor-kit`](kits/animation-kit/index.js) | `createAnimationKit` from `nexusengine/domains/presentation/animation` | `n:presentation` |
| [`rig-transform-kit`](kits/rig-transform-kit.js) | `createRigTransformKit` from `nexusengine/domains/presentation/animation/rig` | None declared |

If installation reports `n:presentation` missing, check the provider in [`n:presentation`](../README.md) before changing the consumer.

For a Sequence, inspect `animation.getDescriptors` from `animation-descriptor-kit`. Match its ports before binding a step.

- Inputs — `type (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — animation playback implementation, asset loading, physical movement, pose solving.
<!-- End generated domain guide. -->
