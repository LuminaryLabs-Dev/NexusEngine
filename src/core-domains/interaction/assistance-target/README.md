<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Assistance Target · `n:interaction:assistance-target`

Own assistance target urgency, attachment, completion, loss, and deterministic selection.

[Interaction exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:assistance-target assistance-target-kit` from the checkout root. Look for `createAssistanceTargetKit` and its public entry.

- Required tokens — `n:interaction`
- Optional tokens — None declared
- Contract evidence — [restored-interaction-behaviors.mjs](../tests/restored-interaction-behaviors.mjs)

Public entry   `nexusengine/domains/interaction/assistance-target`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`assistance-target-kit`](kits/assistance-target-kit/index.js) | `createAssistanceTargetKit` from `nexusengine/domains/interaction/assistance-target` | `n:interaction` |

If installation reports `n:interaction` missing, check the provider in [`n:interaction`](../README.md) before changing the consumer.

For a Sequence, inspect `assistanceTargets.advance` from `assistance-target-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — economy rewards, game rescue rules, vehicle movement.
<!-- End generated domain guide. -->
