<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Modifier · `n:authoring:modifier`

Own modifier authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:modifier authoring-modifier-service-kit` from the checkout root. Look for `createAuthoringModifierServiceKit` and its public entry.

- Required tokens — `n:authoring:mesh`, `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-integration.mjs](../../../../tests/core-domains/core-authoring-integration.mjs)

Public entry   `nexusengine/domains/authoring/modifier`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-modifier-service-kit`](kits/authoring-modifier-service-kit/index.js) | `createAuthoringModifierServiceKit` from `nexusengine/domains/authoring/modifier` | `n:authoring:mesh`, `n:authoring:project` |

If installation reports `n:authoring:mesh` missing, check the provider in [`n:authoring:mesh`](../mesh/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
