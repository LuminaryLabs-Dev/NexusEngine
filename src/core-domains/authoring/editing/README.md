<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Editing · `n:authoring:editing`

Own editable editing contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:editing authoring-editing-session-kit` from the checkout root. Look for `createAuthoringEditingSessionKit` and its public entry.

- Required tokens — `n:authoring:mesh`, `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-foundation.mjs](../../../../tests/core-domains/core-authoring-foundation.mjs), [core-authoring-geometry.mjs](../../../../tests/core-domains/core-authoring-geometry.mjs)

Public entry   `nexusengine/domains/authoring/editing`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-editing-session-kit`](kits/authoring-editing-session-kit/index.js) | `createAuthoringEditingSessionKit` from `nexusengine/domains/authoring/editing` | `n:authoring:mesh`, `n:authoring:project` |

If installation reports `n:authoring:mesh` missing, check the provider in [`n:authoring:mesh`](../mesh/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
