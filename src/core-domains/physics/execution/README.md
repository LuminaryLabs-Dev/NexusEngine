<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Execution · `n:physics:execution`

Schedule one bounded, ordered set of mixed solver jobs per frame.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:execution physics-command-buffer-kit` from the checkout root. Look for `createPhysicsCommandBufferKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/execution`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`physics-command-buffer-kit`](kits/physics-command-buffer-kit/index.js) | `createPhysicsCommandBufferKit` from `nexusengine/domains/physics/execution/physics-command-buffer` | None declared |
| [`physics-event-buffer-kit`](kits/physics-event-buffer-kit/index.js) | `createPhysicsEventBufferKit` from `nexusengine/domains/physics/execution/physics-event-buffer` | None declared |
| [`physics-island-kit`](kits/physics-island-kit/index.js) | `createPhysicsIslandKit` from `nexusengine/domains/physics/execution/physics-island` | None declared |
| [`physics-job-kit`](kits/physics-job-kit/index.js) | `createPhysicsJobKit` from `nexusengine/domains/physics/execution/physics-job` | None declared |
| [`physics-scheduling-kit`](kits/physics-scheduling-kit/index.js) | `createPhysicsSchedulingKit` from `nexusengine/domains/physics/execution/physics-scheduling` | None declared |
| [`physics-barrier-kit`](kits/physics-barrier-kit/index.js) | `createPhysicsBarrierKit` from `nexusengine/domains/physics/execution/physics-barrier` | None declared |
| [`physics-worker-kit`](kits/physics-worker-kit/index.js) | `createPhysicsWorkerKit` from `nexusengine/domains/physics/execution/physics-worker` | None declared |
| [`physics-parallel-dispatch-kit`](kits/physics-parallel-dispatch-kit/index.js) | `createPhysicsParallelDispatchKit` from `nexusengine/domains/physics/execution/physics-parallel-dispatch` | None declared |

For a Sequence, inspect `physicsCommandBuffer.orderCommands` from `physics-command-buffer-kit`. Match its ports before binding a step.

- Inputs — `commands (data)`
- Optional inputs — `capacity (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
