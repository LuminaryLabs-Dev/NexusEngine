# XR Domain

This file is generated from the Domain manifest. Do not edit it directly.

- Path: `n:xr`
- Status: `stable-candidate`
- Registry SHA-256: `ac2ce9c255e39d92e804081f6541c1353c7e3911a09bbbdb0b881bd65c699b04`
- Public entry: `nexusengine/domains/xr`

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
| `n:xr:rig` | Track poses and movement, and deliver normalized input to Interaction. |
| `n:xr:hand-input-adapter` | Normalize desktop, gamepad, touch and simulated input. |
| `n:xr:webxr-hand-adapter-dsk` | Sample WebXR controllers, joints and haptic requests. |
| `n:xr:openxr-hand-adapter-dsk` | Normalize located OpenXR poses from a native host. |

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
