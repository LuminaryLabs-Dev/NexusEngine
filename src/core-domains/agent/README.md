# Agent Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:agent`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/agent`

## Try it

Pause a worker until its child reports a result, then resume the same decision.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-kits/core-agent-worker-recovery.mjs).

```bash
node tests/core-kits/core-agent-worker-recovery.mjs
```

Follow the first `runAgentLoop` case. The worker requests `child:1`. Resume its checkpoint once without evidence, then supply a wake callback with the `child:ready` receipt.

**Expected result**   The idle resume stays `waiting` with one decision. The wake completes the task after two decisions in total. This fixture uses a local decision function.

**If it fails**   If a second decision runs too early, inspect the saved `waitForRefs` and the checkpoint passed to `resume` before increasing the step budget.

Continue to [`n:agent:loop:coordination`](loop/coordination/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own product-neutral observation, proposal, decision-cycle, execution receipt, and replay evidence contracts.

## Owns

- action proposals
- agent observations
- decision cycles
- execution receipts

## Does Not Own

- LLM prompting
- game AI policy
- host tool execution
- model provider

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:agent:worker`](worker/README.md) | Own portable worker identity, bounded assignments and result references. |
| [`n:agent:graph`](graph/README.md) | Own bounded typed agent-work topology and revisioned atomic graph operations. |
| [`n:agent:goal`](goal/README.md) | Own outcome meaning, conditional checks and revision-linked verification over Agent graphs. |
| [`n:agent:decision`](decision/README.md) | Own typed judgments, classification questions and evidence-bound proposal selections. |
| [`n:agent:loop`](loop/README.md) | Own portable agent-loop composition contracts. |
| [`n:agent:loop:step`](loop/step/README.md) | Own step envelopes and immutable outcome transitions. |
| [`n:agent:loop:control`](loop/control/README.md) | Own per-loop lifecycle and continuation. |
| [`n:agent:loop:coordination`](loop/coordination/README.md) | Own parent-child relationships and join outcomes. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `agent-worker-kit` | `nexusengine/domains/agent/worker` | Maintain portable worker assignments and revision-checked result references. |
| `agent-graph-kit` | `nexusengine/domains/agent/graph` | Maintain bounded typed graphs with atomic patches, traversal and replay. |
| `agent-goal-kit` | `nexusengine/domains/agent/goal` | Interpret Agent graphs as evidence-bound conditional goals. |
| `agent-goal-loop-kit` | `nexusengine/domains/agent/loop/goal-graph` | Optionally follow goal graphs through existing model-neutral loop ports. |
| `agent-decision-kit` | `nexusengine/domains/agent/decision` | Validate and retain versioned typed judgments bound to Agent proposals and evidence. |
| `agent-cycle-kit` | `nexusengine/domains/agent/cycle` | Record observations, action proposals, decision cycles, and execution receipts. |

## Lifecycle

- Duplicate install: Return the installed Agent API without duplicate state or systems.
- Snapshot: Serialize Agent state and descriptors.
- Reset: Restore the configured Agent baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-agent-kit-smoke.mjs](../../../tests/core-kits/core-agent-kit-smoke.mjs), [core-agent-loop-canonical-completion-smoke.mjs](../../../tests/core-kits/core-agent-loop-canonical-completion-smoke.mjs), [core-agent-loop-composition-smoke.mjs](../../../tests/core-kits/core-agent-loop-composition-smoke.mjs), [core-agent-loop-coordination-smoke.mjs](../../../tests/core-kits/core-agent-loop-coordination-smoke.mjs), [core-agent-loop-recovery-smoke.mjs](../../../tests/core-kits/core-agent-loop-recovery-smoke.mjs), [core-agent-loop-specialized-smoke.mjs](../../../tests/core-kits/core-agent-loop-specialized-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`agent-cycle-kit`](kits/agent-kit/index.js) | `createAgentKit` from `nexusengine/domains/agent/cycle` | None declared |

For a Sequence, inspect `agent.executionDiagnostics` from `agent-cycle-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
