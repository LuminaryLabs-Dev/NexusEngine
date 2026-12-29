<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Agent Goal · `n:agent:goal`

Own outcome meaning, conditional checks and revision-linked verification over Agent graphs.

[Agent exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:agent:goal agent-goal-kit` from the checkout root. Look for `createAgentGoalKit` and its public entry.

- Required tokens — `n:agent:graph`
- Optional tokens — None declared
- Contract evidence — [core-agent-kit-smoke.mjs](../../../../tests/core-kits/core-agent-kit-smoke.mjs), [core-agent-loop-canonical-completion-smoke.mjs](../../../../tests/core-kits/core-agent-loop-canonical-completion-smoke.mjs), [core-agent-loop-composition-smoke.mjs](../../../../tests/core-kits/core-agent-loop-composition-smoke.mjs), [core-agent-loop-coordination-smoke.mjs](../../../../tests/core-kits/core-agent-loop-coordination-smoke.mjs), [core-agent-loop-recovery-smoke.mjs](../../../../tests/core-kits/core-agent-loop-recovery-smoke.mjs), [core-agent-loop-specialized-smoke.mjs](../../../../tests/core-kits/core-agent-loop-specialized-smoke.mjs)

Public entry   `nexusengine/domains/agent/goal`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`agent-goal-kit`](index.js) | `createAgentGoalKit` from `nexusengine/domains/agent/goal` | `n:agent:graph` |

If installation reports `n:agent:graph` missing, check the provider in [`n:agent:graph`](../graph/README.md) before changing the consumer.

For a Sequence, inspect `agentGoal.map` from `agent-goal-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — `options (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game rules, host execution, provider selection.
<!-- End generated domain guide. -->
