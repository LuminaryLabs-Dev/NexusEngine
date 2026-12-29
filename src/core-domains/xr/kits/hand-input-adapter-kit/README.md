<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# handInputAdapter · `n:xr:hand-input-adapter`

Normalize desktop, gamepad, touch and simulated input.

[XR exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:xr:hand-input-adapter hand-input-adapter-kit` from the checkout root. Look for `createHandInputAdapterKit` and its public entry.

- Required tokens — None declared
- Optional tokens — None declared
- Contract evidence — [core-xr-rig.mjs](../../../../../tests/core-domains/core-xr-rig.mjs), [sequence-production.mjs](../../../../../tests/sequence-production.mjs)

Public entry   `nexusengine/domains/xr/hand-input-adapter`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`hand-input-adapter-kit`](index.js) | `createHandInputAdapterKit` from `nexusengine/domains/xr/hand-input-adapter` | None declared |

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — collision response, device polling loops, native device session creation, rendering.
<!-- End generated domain guide. -->
