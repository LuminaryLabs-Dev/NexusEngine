<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Navigation Landmark Guidance · `n:world:navigation:landmark-guidance`

Own reusable landmark discovery, reach, completion, priority, and proximity state.

Parent   [`n:world:navigation`](../README.md)   ·   [World exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:navigation:landmark-guidance landmark-guidance-kit` from the checkout root. Look for `createLandmarkGuidanceKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [restored-world-behaviors.mjs](../../tests/restored-world-behaviors.mjs)

Public entry   `nexusengine/domains/world/navigation/landmark-guidance`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`landmark-guidance-kit`](kits/landmark-guidance-kit/index.js) | `createLandmarkGuidanceKit` from `nexusengine/domains/world/navigation/landmark-guidance` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../../README.md) before changing the consumer.

For a Sequence, inspect `landmarkGuidance.complete` from `landmark-guidance-kit`. Match its ports before binding a step.

- Inputs — `command (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — UI prompts, agent movement, authored objectives.
<!-- End generated domain guide. -->
