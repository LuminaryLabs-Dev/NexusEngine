<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Third-Person Camera · `n:camera:third-person`

Own renderer-neutral third-person camera follow descriptors.

[Camera exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:camera:third-person third-person-camera-kit` from the checkout root. Look for `createThirdPersonCameraKit` and its public entry.

- Required tokens — `character:resolution`, `motion:velocity`, `n:camera`
- Optional tokens — None declared
- Contract evidence — [third-person-camera-restoration.mjs](../../presentation/tests/third-person-camera-restoration.mjs)

Public entry   `nexusengine/domains/camera/third-person`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`third-person-camera-kit`](kits/third-person-camera-kit/index.js) | `createThirdPersonCameraKit` from `nexusengine/domains/camera/third-person` | `character:resolution`, `motion:velocity`, `n:camera` |
| [`camera-world-occlusion-adapter-kit`](../adapters/camera-world-occlusion-adapter-kit/index.js) | `createCameraWorldOcclusionAdapterKit` from `nexusengine/domains/camera/adapters/camera-world-occlusion` | `camera:third-person-descriptor`, `physics:query`, `world:terrain-sampling` |

If installation reports `character:resolution` missing, check the provider in [`n:actor:character`](../../actor/character/README.md) before changing the consumer.

For a Sequence, inspect `thirdPersonCamera.getDescriptor` from `third-person-camera-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — character motion, raw input, renderer camera objects, world occlusion queries.
<!-- End generated domain guide. -->
