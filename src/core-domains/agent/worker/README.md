# Agent Worker

`n:agent:worker` owns portable identity and versioned assignments. Install
`createAgentWorkerKit()` after Agent for `engine.n.agentWorker`, or use pure
create/assign/transition/restore functions from `nexusengine/domains/agent/worker`.

Assignments contain `id`, `version`, `outcomeRef`, `loopId`, explicit `capabilities`
and `gateRefs`. Optional graph, source, target and parent-delegation references
point to existing owners. Roles are metadata. No provider or world is mandatory.
Every change checks the worker revision. Completion requires a receipt but never
accepts a parent goal. Archive previous results before assigning fresh identities.

The optional `runAssignedWorker` from `nexusengine/kits/agent/loop-host` composes
`runAgentLoop` with authorize, observe, decide, execute, verify, limits, signal and
checkpoint ports. Decisions retain actual usage, including zero model calls.
The host must enforce scope, allocated budgets, leases and current source/graph
revisions. A Worker record grants no authority. The host owns scheduling and
serialized source commits; Harness routing remains capability resolution.

Persist worker checkpoints atomically. Resume requires matching worker revision,
assignment content, loop and outcome. Pending operations use `resolvePending`;
uncertain decisions never automatically repeat inference. Terminal blocked
checkpoints require explicit host reconciliation before resumption. Provider
accounting remains external to Worker reset and replay.


## Goal-bound production assignments

The optional Production Worker route binds an assignment to an existing Agent Goal/Graph
revision, a bounded versioned `contextRef`, source read/write references and explicit
capabilities. The context packet references relevant decisions, sibling commitments,
evidence and expected outputs. The text is a handoff, **not** authority to run tools.
Legacy Worker assignments remain valid without a graph or context.

A Worker can enter `waiting` after an evidence-bound loop wait, with the same
assignment identity and budget. Resume requires its complete checkpoint plus a
trusted wake receipt. A waiting Worker cannot be reassigned or silently started as
a fresh loop. Child completion does not accept the parent's goal.

<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
## Agent Worker · `n:agent:worker`

Own portable worker identity, bounded assignments and result references.

[Agent exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:agent:worker agent-worker-kit` from the checkout root. Look for `createAgentWorkerKit` and its public entry.

- Required tokens — `n:agent`
- Optional tokens — None declared
- Contract evidence — [core-agent-kit-smoke.mjs](../../../../tests/core-kits/core-agent-kit-smoke.mjs), [core-agent-loop-canonical-completion-smoke.mjs](../../../../tests/core-kits/core-agent-loop-canonical-completion-smoke.mjs), [core-agent-loop-composition-smoke.mjs](../../../../tests/core-kits/core-agent-loop-composition-smoke.mjs), [core-agent-loop-coordination-smoke.mjs](../../../../tests/core-kits/core-agent-loop-coordination-smoke.mjs), [core-agent-loop-recovery-smoke.mjs](../../../../tests/core-kits/core-agent-loop-recovery-smoke.mjs), [core-agent-loop-specialized-smoke.mjs](../../../../tests/core-kits/core-agent-loop-specialized-smoke.mjs)

Public entry   `nexusengine/domains/agent/worker`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`agent-worker-kit`](index.js) | `createAgentWorkerKit` from `nexusengine/domains/agent/worker` | `n:agent` |

If installation reports `n:agent` missing, check the provider in [`n:agent`](../README.md) before changing the consumer.

For a Sequence, inspect `agentWorker.create` from `agent-worker-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — goal acceptance, host scheduling, provider selection, tool execution.
<!-- End generated domain guide. -->
