# Host GPU Domain

`n:host:gpu` owns the shared GPU environment used by engine consumers.

It owns portable device identity, resource identity/usage/revision/residency/lifetime, cross-consumer readiness, and coordinated device-loss recovery. Concrete WebGPU handles remain inside the WebGPU Host provider.

It does not own Compute kernels or dispatch semantics, Render materials/passes/draw semantics, World meaning, or product/game logic.

The intended relationship is:

```text
World semantics
      ↓
Compute ──writes──┐
                  │
              n:host:gpu
                  │
Render ───reads───┘
```

Compute and Render may resolve provider-private handles only inside their concrete execution providers. Portable Core snapshots and receipts contain resource IDs and revisions, never `GPUDevice`, `GPUBuffer`, `GPUTexture`, or other native objects.

<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
## Host GPU · `n:host:gpu`

Own the shared GPU environment, portable physical-resource identity, device lifecycle, cross-consumer readiness, and recovery used by Compute and Render.

[Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host`](../README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — WGSL compute semantics, compute algorithms, draw semantics, game logic, raw GPU handles in portable state, render materials, world-generation rules.

| Domain | Responsibility |
| --- | --- |
| [`n:host:gpu:capability`](README.md#domain-host-gpu-capability) | Own backend-neutral GPU features, limits, profiles, and compatibility requirements. |
| [`n:host:gpu:device`](README.md#domain-host-gpu-device) | Own portable logical GPU device identity and the device lifecycle shared by GPU consumers. |
| [`n:host:gpu:resource`](README.md#domain-host-gpu-resource) | Own portable shared GPU-resource identity, usage, revision, residency, references, and lifetime. |
| [`n:host:gpu:synchronization`](README.md#domain-host-gpu-synchronization) | Own engine-level cross-consumer ownership, readiness, transitions, and completion state for shared GPU resources. |
| [`n:host:gpu:recovery`](README.md#domain-host-gpu-recovery) | Own shared device-loss records, resource invalidation, and restoration coordination. |

<a id="domain-host-gpu-capability"></a>

## Host GPU Capability · `n:host:gpu:capability`

Own backend-neutral GPU features, limits, profiles, and compatibility requirements.

Parent   [`n:host:gpu`](README.md)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:capability` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — compute dispatch, device acquisition, render pipelines.

<a id="domain-host-gpu-device"></a>

## Host GPU Device · `n:host:gpu:device`

Own portable logical GPU device identity and the device lifecycle shared by GPU consumers.

Parent   [`n:host:gpu`](README.md)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:device` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — compute pipelines, raw GPUDevice handles, render passes.

| Domain | Responsibility |
| --- | --- |
| [`n:host:gpu:device:adapter`](README.md#domain-host-gpu-device-adapter) | Own portable adapter discovery and selection semantics. |
| [`n:host:gpu:device:logical-device`](README.md#domain-host-gpu-device-logical-device) | Own logical-device acquisition, identity, generation, and state. |
| [`n:host:gpu:device:queue`](README.md#domain-host-gpu-device-queue) | Own portable shared-queue submission ordering and completion receipts. |
| [`n:host:gpu:device:lifecycle`](README.md#domain-host-gpu-device-lifecycle) | Own readiness, loss, release, and generation transitions for the shared logical GPU device. |

<a id="domain-host-gpu-device-adapter"></a>

## Host GPU Adapter · `n:host:gpu:device:adapter`

Own portable adapter discovery and selection semantics.

Parent   [`n:host:gpu:device`](README.md#domain-host-gpu-device)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:device:adapter` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu:device`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu:device`](README.md#domain-host-gpu-device) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — product preference policy, raw GPUAdapter handles, render surfaces.

<a id="domain-host-gpu-device-logical-device"></a>

## Host GPU Logical Device · `n:host:gpu:device:logical-device`

Own logical-device acquisition, identity, generation, and state.

Parent   [`n:host:gpu:device`](README.md#domain-host-gpu-device)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:device:logical-device` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu:device`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu:device`](README.md#domain-host-gpu-device) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — raw GPUDevice handles, resource interpretation, shader execution.

<a id="domain-host-gpu-device-queue"></a>

## Host GPU Queue · `n:host:gpu:device:queue`

Own portable shared-queue submission ordering and completion receipts.

Parent   [`n:host:gpu:device`](README.md#domain-host-gpu-device)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:device:queue` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu:device`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu:device`](README.md#domain-host-gpu-device) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Compute graph ordering, Render pass meaning, raw GPUQueue handles.

<a id="domain-host-gpu-device-lifecycle"></a>

## Host GPU Device Lifecycle · `n:host:gpu:device:lifecycle`

Own readiness, loss, release, and generation transitions for the shared logical GPU device.

Parent   [`n:host:gpu:device`](README.md#domain-host-gpu-device)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:device:lifecycle` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu:device`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu:device`](README.md#domain-host-gpu-device) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — product restart policy, provider-specific repair, render frame lifecycle.

<a id="domain-host-gpu-resource"></a>

## Host GPU Resource · `n:host:gpu:resource`

Own portable shared GPU-resource identity, usage, revision, residency, references, and lifetime.

Parent   [`n:host:gpu`](README.md)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:resource` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — compute kernel meaning, raw GPUBuffer handles, raw GPUTexture handles, render material meaning.

<a id="domain-host-gpu-synchronization"></a>

## Host GPU Synchronization · `n:host:gpu:synchronization`

Own engine-level cross-consumer ownership, readiness, transitions, and completion state for shared GPU resources.

Parent   [`n:host:gpu`](README.md)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:synchronization` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Runtime clocks, backend barrier handles, gameplay scheduling.

<a id="domain-host-gpu-recovery"></a>

## Host GPU Recovery · `n:host:gpu:recovery`

Own shared device-loss records, resource invalidation, and restoration coordination.

Parent   [`n:host:gpu`](README.md)   ·   [Host exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:host:gpu:recovery` from the checkout root. Look for the owner and any child addresses.

- Required tokens — `n:host:gpu`
- Optional tokens — None declared
- Contract evidence — [core-gpu-host-smoke.mjs](../../../../tests/core-domains/core-gpu-host-smoke.mjs)

This address has no same-name package export. Follow [`n:host:gpu`](README.md) or a listed Kit import.

This address groups responsibilities. It has no directly registered Kit.

Outside this domain — Compute kernel recreation, Render material recreation, application reload policy.
<!-- End generated domain guide. -->
