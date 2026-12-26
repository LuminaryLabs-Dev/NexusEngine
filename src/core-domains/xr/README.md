# XR Domain

This file is generated from the Domain manifest. Do not edit it directly.

- Path: `n:xr`
- Status: `stable-candidate`
- Registry SHA-256: `90f1972034e0f819b4f210e0a4b2848f95946e295311fbc79247677db211e9dc`
- Public entry: `nexusengine/domains/xr`

## Responsibility

Normalize tracked player state and device samples for optional immersive and flat applications.

## Owns

- locomotion intent
- rig state
- tracking samples

## Does Not Own

- collision response
- device polling loops
- rendering
- session creation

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
