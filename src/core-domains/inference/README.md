# Inference Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:inference`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/inference`

## Try it

Route concurrent model requests without assigning more work than the available instances can accept.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-kits/core-agent-inference-routing-smoke.mjs).

```bash
node tests/core-kits/core-agent-inference-routing-smoke.mjs
```

Reserve requests `1` and `2` on the local provider pool. Try request `3` before and after releasing `1`. Follow the separate failover case that excludes the first instance.

**Expected result**   The first two reservations use different instances. The third initially returns `null`, then succeeds. Failover selects `second` without calling a live model.

**If it fails**   For a pending request, check model IDs, free capacity, excluded instances and outstanding reservation IDs before adding another provider.

Continue to [`n:harness:routing`](../harness/routing/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own canonical inference requests, execution, results and usage receipts.

## Owns

- inference execution
- inference requests
- inference results
- inference usage receipts

## Does Not Own

- GPU scheduling
- agent decisions
- network transport

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:inference:provider`](provider/README.md) | Own provider identities, deployments, instance admission, selection and failover. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `inference-contract-kit` | `nexusengine/domains/inference/contract` | Validate neutral inference request and result envelopes. |
| `inference-provider-pool-kit` | `nexusengine/domains/inference/provider` | Register inference endpoints and reserve bounded instance capacity. |

## Lifecycle

- Duplicate install: Return the installed Inference API without duplicate state or systems.
- Snapshot: Serialize Inference state and descriptors.
- Reset: Restore the configured Inference baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-agent-inference-routing-smoke.mjs](../../../tests/core-kits/core-agent-inference-routing-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`inference-contract-kit`](contract/index.js) | `createInferenceContractKit` from `nexusengine/domains/inference/contract` | None declared |

For a Sequence, inspect `inference.normalizeDecisionResponse` from `inference-contract-kit`. Match its ports before binding a step.

- Inputs — `value (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
