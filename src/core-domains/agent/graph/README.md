<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Agent Graph · `n:agent:graph`

Own bounded typed agent-work topology and revisioned atomic graph operations.

[Agent exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:agent:graph agent-graph-kit` from the checkout root. Look for `createAgentGraphKit` and its public entry.

- Required tokens — `n:agent`
- Optional tokens — None declared
- Contract evidence — [core-agent-kit-smoke.mjs](../../../../tests/core-kits/core-agent-kit-smoke.mjs), [core-agent-loop-canonical-completion-smoke.mjs](../../../../tests/core-kits/core-agent-loop-canonical-completion-smoke.mjs), [core-agent-loop-composition-smoke.mjs](../../../../tests/core-kits/core-agent-loop-composition-smoke.mjs), [core-agent-loop-coordination-smoke.mjs](../../../../tests/core-kits/core-agent-loop-coordination-smoke.mjs), [core-agent-loop-recovery-smoke.mjs](../../../../tests/core-kits/core-agent-loop-recovery-smoke.mjs), [core-agent-loop-specialized-smoke.mjs](../../../../tests/core-kits/core-agent-loop-specialized-smoke.mjs)

Public entry   `nexusengine/domains/agent/graph`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`agent-graph-kit`](index.js) | `createAgentGraphKit` from `nexusengine/domains/agent/graph` | `n:agent` |

If installation reports `n:agent` missing, check the provider in [`n:agent`](../README.md) before changing the consumer.

For a Sequence, inspect `agentGraph.apply` from `agent-graph-kit`. Match its ports before binding a step.

- Inputs — `id (data)`, `patch (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — goal acceptance, host execution, model selection.
<!-- End generated domain guide. -->
