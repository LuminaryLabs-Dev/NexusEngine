<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Orchestration · `n:build:orchestration`

Own normalized requests, target sets, deterministic plans, approvals, execution, and receipts.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:orchestration build-request-kit` from the checkout root. Look for `createBuildRequestKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/orchestration`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`build-request-kit`](kits/build-request-kit/index.js) | `createBuildRequestKit` from `nexusengine/domains/build/orchestration/build-request` | `n:build:orchestration` |
| [`target-set-kit`](kits/target-set-kit/index.js) | `createTargetSetKit` from `nexusengine/domains/build/orchestration/target-set` | `n:build` |
| [`build-plan-kit`](kits/build-plan-kit/index.js) | `createBuildPlanKit` from `nexusengine/domains/build/orchestration/build-plan` | `n:build:classification`, `n:build:compile`, `n:build:orchestration`, `n:build:target`, `n:build:toolchain` |
| [`build-approval-kit`](kits/build-approval-kit/index.js) | `createBuildApprovalKit` from `nexusengine/domains/build/orchestration/build-approval` | `build:build-plan` |
| [`build-execution-kit`](kits/build-execution-kit/index.js) | `createBuildExecutionKit` from `nexusengine/domains/build/orchestration/build-execution` | `build:android-xr-target`, `build:artifact-cache`, `build:artifact-integrity`, `build:artifact-manifest`, `build:artifact-output`, `build:build-approval`, `build:build-plan`, `build:build-receipt`, `build:build-request`, `build:capability-resolution`, `build:dependency-analysis`, `build:dependency-source`, `build:effect-analysis`, `build:execution-ir`, `build:fallback-selection`, `build:host-native-target`, `build:ir-validation`, `build:isolated-stage`, `build:javascript-ast`, `build:kit-ir`, `build:module-graph`, `build:pcvr-target`, `build:portability-classifier`, `build:project-immutability`, `build:project-source`, `build:rust-lowering`, `build:source-fingerprint`, `build:source-map`, `build:target-validation`, `build:toolchain-discovery`, `build:toolchain-source`, `build:type-analysis`, `build:web-live-target`, `build:web-static-target` |
| [`build-receipt-kit`](kits/build-receipt-kit/index.js) | `createBuildReceiptKit` from `nexusengine/domains/build/orchestration/build-receipt` | `n:build:orchestration` |

If installation reports `n:build:orchestration` missing, check the provider in [`n:build:orchestration`](README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
