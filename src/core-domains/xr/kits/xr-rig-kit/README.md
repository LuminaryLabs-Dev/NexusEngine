<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# xrRig · `n:xr:rig`

Track poses and movement, and deliver normalized input to Interaction.

[XR exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:xr:rig xr-rig-kit` from the checkout root. Look for `createXRRigKit` and its public entry.

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-xr-rig.mjs](../../../../../tests/core-domains/core-xr-rig.mjs), [sequence-production.mjs](../../../../../tests/sequence-production.mjs)

Public entry   `nexusengine/domains/xr/rig`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`xr-rig-kit`](index.js) | `createXRRigKit` from `nexusengine/domains/xr/rig` | None declared |

For a Sequence, inspect `xrRig.recenter` from `xr-rig-kit`. Match its ports before binding a step.

- Inputs — `origin (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — collision response, device polling loops, native device session creation, rendering.
<!-- End generated domain guide. -->
