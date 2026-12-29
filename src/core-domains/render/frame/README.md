<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Frame · `n:render:frame`

Sequence frame submission and device recovery.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:frame frame-lifecycle-kit` from the checkout root. Look for `createFrameLifecycleKit` and its public entry.

- Required tokens — `n:render`, `render:frame-schema`, `render:render-graph`, `render:surface`
- Optional tokens — None declared
- Contract evidence — [core-surface-frame-scene.mjs](../../../../tests/core-domains/core-surface-frame-scene.mjs)

Public entry   `nexusengine/domains/render/frame`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`frame-lifecycle-kit`](kits/frame-lifecycle-kit/index.js) | `createFrameLifecycleKit` from `nexusengine/domains/render/frame/frame-lifecycle` | None declared |
| [`frame-request-kit`](kits/frame-request-kit/index.js) | `createFrameRequestKit` from `nexusengine/domains/render/frame/frame-request` | None declared |
| [`frame-context-kit`](kits/frame-context-kit/index.js) | `createFrameContextKit` from `nexusengine/domains/render/frame/frame-context` | None declared |
| [`frame-command-kit`](kits/frame-command-kit/index.js) | `createFrameCommandKit` from `nexusengine/domains/render/frame/frame-command` | None declared |
| [`frame-timing-kit`](kits/frame-timing-kit/index.js) | `createFrameTimingKit` from `nexusengine/domains/render/frame/frame-timing` | None declared |
| [`frame-pacing-kit`](kits/frame-pacing-kit/index.js) | `createFramePacingKit` from `nexusengine/domains/render/frame/frame-pacing` | None declared |
| [`frame-budget-kit`](kits/frame-budget-kit/index.js) | `createFrameBudgetKit` from `nexusengine/domains/render/frame/frame-budget` | None declared |
| [`frame-fence-kit`](kits/frame-fence-kit/index.js) | `createFrameFenceKit` from `nexusengine/domains/render/frame/frame-fence` | None declared |
| [`frame-submit-kit`](kits/frame-submit-kit/index.js) | `createFrameSubmitKit` from `nexusengine/domains/render/frame/frame-submit` | None declared |
| [`frame-present-kit`](kits/frame-present-kit/index.js) | `createFramePresentKit` from `nexusengine/domains/render/frame/frame-present` | None declared |
| [`context-loss-kit`](kits/context-loss-kit/index.js) | `createContextLossKit` from `nexusengine/domains/render/frame/context-loss` | None declared |
| [`frame-recovery-kit`](kits/frame-recovery-kit/index.js) | `createFrameRecoveryKit` from `nexusengine/domains/render/frame/frame-recovery` | None declared |

For a Sequence, inspect `renderFrameLifecycle.evaluate` from `frame-lifecycle-kit`. Match its ports before binding a step.

- Inputs — `state (data)`, `event (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — platform handles and device ownership.
<!-- End generated domain guide. -->
