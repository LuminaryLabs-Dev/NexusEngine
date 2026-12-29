<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Interaction Input · `n:interaction:input`

Own semantic input actions, axes, contexts, bindings, dead zones, and adapter contracts.

[Interaction exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:interaction:input input-contract-kit` from the checkout root. Look for `createInputKit` and its public entry.

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-input-kit-smoke.mjs](../../../../tests/core-kits/core-input-kit-smoke.mjs)

Public entry   `nexusengine/domains/interaction/input`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`input-contract-kit`](kits/input-kit/index.js) | `createInputKit` from `nexusengine/domains/interaction/input` | None declared |

For a Sequence, inspect `input.getDescriptors` from `input-contract-kit`. Match its ports before binding a step.

- Inputs — `type (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — browser events, device polling, game commands, native input SDK.
<!-- End generated domain guide. -->
