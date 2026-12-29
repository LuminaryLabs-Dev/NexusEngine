# XR Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:xr`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/xr`

## Try it

Prevent an unintended door activation when a controller reconnects with its button held.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-domains/core-xr-rig.mjs).

```bash
node tests/core-domains/core-xr-rig.mjs
```

Follow the held-input case for `pilot`. Interrupt the press with a missing gamepad, suspend the rig and restore its snapshot. Resume held, release, then press and release again.

**Expected result**   The log contains one cancellation followed by one activation on the fresh gesture. These are simulated samples. Check physical tracking and input again on each target headset.

**If it fails**   If reconnecting activates the door, inspect the restored held state and release handling. Keep the same player, hand and target identities while tracing the event.

Continue to [`n:interaction:input`](../interaction/input/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own portable XR session transitions and frame timing. Normalize tracked player state and device samples for optional immersive and flat applications.

## Owns

- frame sequence
- locomotion intent
- rig state
- session state
- tracking samples

## Does Not Own

- collision response
- device polling loops
- native device session creation
- rendering

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:xr:rig`](kits/xr-rig-kit/README.md) | Track poses and movement, and deliver normalized input to Interaction. |
| [`n:xr:hand-input-adapter`](kits/hand-input-adapter-kit/README.md) | Normalize desktop, gamepad, touch and simulated input. |
| [`n:xr:webxr-hand-adapter-dsk`](kits/webxr-hand-adapter-dsk/README.md) | Sample WebXR controllers, joints and haptic requests. |
| [`n:xr:openxr-hand-adapter-dsk`](kits/openxr-hand-adapter-dsk/README.md) | Normalize located OpenXR poses from a native host. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `xr-rig-kit` | `nexusengine/domains/xr/rig` | Track poses and movement, and deliver normalized input to Interaction. |
| `hand-input-adapter-kit` | `nexusengine/domains/xr/hand-input-adapter` | Normalize desktop, gamepad, touch and simulated input. |
| `webxr-hand-adapter-dsk` | `nexusengine/domains/xr/webxr-hand-adapter-dsk` | Sample WebXR controllers, joints and haptic requests. |
| `openxr-hand-adapter-dsk` | `nexusengine/domains/xr/openxr-hand-adapter-dsk` | Normalize located OpenXR poses from a native host. |

## Lifecycle

- Duplicate install: Return the installed XR API without duplicate state or systems.
- Snapshot: Serialize XR state and descriptors.
- Reset: Restore the configured XR baseline.

## Public entry points

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-xr-rig.mjs](../../../tests/core-domains/core-xr-rig.mjs), [sequence-production.mjs](../../../tests/sequence-production.mjs)

This address groups responsibilities. It has no directly registered Kit.
