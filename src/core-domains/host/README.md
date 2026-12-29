# Host Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:host`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/host`

## Try it

Share a buffer between a compute writer and a render reader, then release it safely.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-gpu-host-smoke.mjs).

```bash
node tests/core-domains/core-gpu-host-smoke.mjs
```

In the contract provider, reserve `shared` for storage, vertex and indirect use. Trace `completeWrite`, `beginRead` and `completeRead`. Attempt eviction while `cell-42` still retains the resource.

**Expected result**   The buffer moves through `ready`, `in-use` and `available`. Eviction fails until the cell releases its reference. The fixture uses a simulated device.

**If it fails**   If eviction fails after the draw, inspect outstanding retains separately from read completion. Ending a read does not release a cell's ownership.

Continue to [`n:host:gpu:resource`](gpu/README.md#domain-host-gpu-resource) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own host capability descriptors, fallback contracts, and shared physical execution-environment ownership while keeping backend handles provider-private.

## Owns

- fallback selection contracts
- host capability descriptors
- host requirement contracts
- shared execution-environment identity

## Does Not Own

- application process lifecycle
- compute algorithms
- raw platform handles in portable state
- renderer implementation
- storage implementation

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:host:gpu`](gpu/README.md) | Own the shared GPU environment, portable physical-resource identity, device lifecycle, cross-consumer readiness, and recovery used by Compute and Render. |
| [`n:host:gpu:capability`](gpu/README.md#domain-host-gpu-capability) | Own backend-neutral GPU features, limits, profiles, and compatibility requirements. |
| [`n:host:gpu:device`](gpu/README.md#domain-host-gpu-device) | Own portable logical GPU device identity and the device lifecycle shared by GPU consumers. |
| [`n:host:gpu:device:adapter`](gpu/README.md#domain-host-gpu-device-adapter) | Own portable adapter discovery and selection semantics. |
| [`n:host:gpu:device:logical-device`](gpu/README.md#domain-host-gpu-device-logical-device) | Own logical-device acquisition, identity, generation, and state. |
| [`n:host:gpu:device:queue`](gpu/README.md#domain-host-gpu-device-queue) | Own portable shared-queue submission ordering and completion receipts. |
| [`n:host:gpu:device:lifecycle`](gpu/README.md#domain-host-gpu-device-lifecycle) | Own readiness, loss, release, and generation transitions for the shared logical GPU device. |
| [`n:host:gpu:resource`](gpu/README.md#domain-host-gpu-resource) | Own portable shared GPU-resource identity, usage, revision, residency, references, and lifetime. |
| [`n:host:gpu:synchronization`](gpu/README.md#domain-host-gpu-synchronization) | Own engine-level cross-consumer ownership, readiness, transitions, and completion state for shared GPU resources. |
| [`n:host:gpu:recovery`](gpu/README.md#domain-host-gpu-recovery) | Own shared device-loss records, resource invalidation, and restoration coordination. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `host-capability-kit` | `nexusengine/domains/host/capabilities` | Describe available host capabilities and select declarative fallback modes. |

## Lifecycle

- Duplicate install: Return the installed Host API without duplicate state or systems.
- Snapshot: Serialize Host state and descriptors.
- Reset: Restore the configured Host baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-domain-kits-smoke.mjs](../../../tests/core-domain-kits-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`host-capability-kit`](kits/host-capability-kit/index.js) | `createHostCapabilityKit` from `nexusengine/domains/host/capabilities` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.
