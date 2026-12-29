<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Agent Decision · `n:agent:decision`

Own typed judgments, classification questions and evidence-bound proposal selections.

[Agent exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:agent:decision agent-decision-kit` from the checkout root. Look for `createAgentDecisionKit` and its public entry.

- Required tokens — `n:agent`
- Optional tokens — None declared
- Contract evidence — [core-agent-kit-smoke.mjs](../../../../tests/core-kits/core-agent-kit-smoke.mjs), [core-agent-loop-canonical-completion-smoke.mjs](../../../../tests/core-kits/core-agent-loop-canonical-completion-smoke.mjs), [core-agent-loop-composition-smoke.mjs](../../../../tests/core-kits/core-agent-loop-composition-smoke.mjs), [core-agent-loop-coordination-smoke.mjs](../../../../tests/core-kits/core-agent-loop-coordination-smoke.mjs), [core-agent-loop-recovery-smoke.mjs](../../../../tests/core-kits/core-agent-loop-recovery-smoke.mjs), [core-agent-loop-specialized-smoke.mjs](../../../../tests/core-kits/core-agent-loop-specialized-smoke.mjs)

Public entry   `nexusengine/domains/agent/decision`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`agent-decision-kit`](index.js) | `createAgentDecisionKit` from `nexusengine/domains/agent/decision` | `n:agent` |

If installation reports `n:agent` missing, check the provider in [`n:agent`](../README.md) before changing the consumer.

For a Sequence, inspect `decision.read` from `agent-decision-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — application policy, provider transport, tool execution.
<!-- End generated domain guide. -->
