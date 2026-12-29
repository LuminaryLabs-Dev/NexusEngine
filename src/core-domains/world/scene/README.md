<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# World Scene · `n:world:scene`

Own host-neutral scene identity, lifecycle, transition, binding descriptors, and scene snapshots.

[World exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:world:scene scene-lifecycle-kit` from the checkout root. Look for `createSceneKit` and its public entry.

- Required tokens — `n:world`
- Optional tokens — None declared
- Contract evidence — [core-scene-kit-smoke.mjs](../../../../tests/core-kits/core-scene-kit-smoke.mjs)

Public entry   `nexusengine/domains/world/scene`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`scene-lifecycle-kit`](kits/scene-kit/index.js) | `createSceneKit` from `nexusengine/domains/world/scene` | `n:world` |

If installation reports `n:world` missing, check the provider in [`n:world`](../README.md) before changing the consumer.

For a Sequence, inspect `scene.enterScene` from `scene-lifecycle-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `request (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored levels, browser scene host, native scene host, renderer scene graph.
<!-- End generated domain guide. -->
