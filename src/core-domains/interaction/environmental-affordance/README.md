<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Environmental Affordance · `n:interaction:environmental-affordance`

Own portable affordance proximity and activation state.

[Interaction exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:environmental-affordance environmental-affordance-kit` from the checkout root. Look for `createEnvironmentalAffordanceKit` and its public entry.

- Required tokens — `n:interaction`
- Optional tokens — None declared
- Contract evidence — [restored-interaction-behaviors.mjs](../tests/restored-interaction-behaviors.mjs)

Public entry   `nexusengine/domains/interaction/environmental-affordance`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`environmental-affordance-kit`](kits/environmental-affordance-kit/index.js) | `createEnvironmentalAffordanceKit` from `nexusengine/domains/interaction/environmental-affordance` | `n:interaction` |

If installation reports `n:interaction` missing, check the provider in [`n:interaction`](../README.md) before changing the consumer.

For a Sequence, inspect `environmentalAffordances.activate` from `environmental-affordance-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game objective effects, presentation prompts, world mutation.
<!-- End generated domain guide. -->
