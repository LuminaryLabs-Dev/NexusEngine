# Compute Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:compute`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/compute`

## Try it

Calculate updated transforms before culling the visible instances for a frame.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-compute-domain-smoke.mjs).

```bash
node tests/core-domains/core-compute-domain-smoke.mjs
```

Inspect `gpu-scene-frame` with `getExecutionPlan`. Trace `visible-instances` from the interpolation node to the culling node, then compare the requested order with the headless provider's output.

**Expected result**   `validateGraph` accepts the graph and the order is `interpolate` followed by `cull`. A headless provider verifies ordering only. Measure GPU execution on the selected device.

**If it fails**   If culling sees stale transforms, check the shared buffer ID and the `dependsOn` edge. For a live device also check when the write completed.

Continue to [`n:host:gpu:synchronization`](../host/gpu/README.md#domain-host-gpu-synchronization) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own portable compute graphs, resource requirements, dispatch intent, executor hosting, and execution-family contracts.

## Owns

- compute execution contracts
- compute executor hosting
- compute graphs
- compute resource requirements
- dispatch intent

## Does Not Own

- authored world rules
- gameplay meaning
- physics solving
- renderer passes
- shared physical GPU ownership

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:compute:graph`](graph/README.md) | Own portable compute topology, dependencies, and deterministic plans. |
| [`n:compute:graph:node`](graph/README.md#domain-compute-graph-node) | Own portable node identity, ports, operations, and requirements. |
| [`n:compute:graph:dependency`](graph/README.md#domain-compute-graph-dependency) | Own data, control, and barrier dependencies. |
| [`n:compute:graph:plan`](graph/README.md#domain-compute-graph-plan) | Own deterministic validation, ordering, partitioning, and batching. |
| [`n:compute:resource`](resource/README.md) | Own portable compute resource requirements, access intent, and receipts. |
| [`n:compute:resource:buffer`](resource/README.md#domain-compute-resource-buffer) | Own portable compute buffer size, usage, and access semantics. |
| [`n:compute:resource:image`](resource/README.md#domain-compute-resource-image) | Own portable compute image format, view, and access semantics. |
| [`n:compute:resource:binding`](resource/README.md#domain-compute-resource-binding) | Own portable compute binding slots, layouts, and sets. |
| [`n:compute:dispatch`](dispatch/README.md) | Own provider-neutral execution intent, workgroups, submissions, and receipts. |
| [`n:compute:dispatch:workgroup`](dispatch/README.md#domain-compute-dispatch-workgroup) | Own portable workgroup shape and count semantics. |
| [`n:compute:host`](host/README.md) | Own compute executor compatibility, deterministic selection, and lifecycle. |
| [`n:compute:host:capability`](host/README.md#domain-compute-host-capability) | Own compute-specific features, limits, requirements, and profiles. |
| [`n:compute:host:selection`](host/README.md#domain-compute-host-selection) | Own deterministic compatibility, preferences, and executor selection. |
| [`n:compute:host:lifecycle`](host/README.md#domain-compute-host-lifecycle) | Own acquisition, readiness, recovery, and release contracts for compute executors. |
| [`n:compute:host:execution`](host/execution/README.md) | Own execution-family classification and realization of portable compute work. |
| [`n:compute:host:execution:gpu`](host/execution/gpu/README.md) | Own GPU-class compute execution semantics over Host GPU resources. |
| [`n:compute:host:execution:gpu:vulkan`](host/execution/gpu/vulkan/README.md) | Own portable Vulkan compute contracts over a Host GPU environment without pretending a browser runtime exists. |
| [`n:compute:host:execution:gpu:opengl`](host/execution/gpu/opengl/README.md) | Own portable OpenGL compute contracts over a Host GPU environment without pretending a browser runtime exists. |
| [`n:compute:host:execution:cpu`](host/execution/cpu/README.md) | Own processor-class compute execution and deterministic CPU fallback. |
| [`n:compute:host:execution:cpu:javascript`](host/execution/cpu/javascript/README.md) | Own JavaScript and Worker execution of portable Compute graphs. |
| [`n:compute:host:execution:cpu:wasm`](host/execution/cpu/wasm/README.md) | Own WebAssembly compute execution, memory, SIMD, and threading contracts. |
| [`n:compute:host:execution:cpu:native`](host/execution/cpu/native/README.md) | Own native CPU extension contracts for threads, vector execution, and synchronization. |
| [`n:compute:model`](model/README.md) | Own model descriptors, registry and capabilities. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `compute-graph-kit` | `nexusengine/domains/compute/graph` | Validate compute descriptors, create deterministic dependency-ordered dispatch plans, and execute them through an injected provider or Compute Host. |
| `model-registry-kit` | `nexusengine/domains/compute/model` | Register model descriptors and capabilities without executing inference. |

## Lifecycle

- Duplicate install: Return the installed Compute API without duplicate state or systems.
- Snapshot: Serialize Compute state and descriptors.
- Reset: Restore the configured Compute baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-compute-domain-smoke.mjs](../../../tests/core-domains/core-compute-domain-smoke.mjs), [core-gpu-shared-resource-smoke.mjs](../../../tests/core-domains/core-gpu-shared-resource-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`compute-graph-kit`](kits/compute-kit/index.js) | `createComputeKit` from `nexusengine/domains/compute/graph` | None declared |

For a Sequence, inspect `compute.getExecutionPlan` from `compute-graph-kit`. Match its ports before binding a step.

- Inputs — `id (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
