<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Skin · `n:authoring:skin`

Own skin authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:skin authoring-skin-service-kit` from the checkout root. Look for `createAuthoringSkinServiceKit` and its public entry.

- Required tokens — `n:authoring:brush`, `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig`
- Optional tokens — None declared
- Contract evidence — [core-authoring-surfaces-rig.mjs](../../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

Public entry   `nexusengine/domains/authoring/skin`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-skin-service-kit`](kits/authoring-skin-service-kit/index.js) | `createAuthoringSkinServiceKit` from `nexusengine/domains/authoring/skin` | `n:authoring:brush`, `n:authoring:mesh`, `n:authoring:project`, `n:authoring:rig` |

If installation reports `n:authoring:brush` missing, check the provider in [`n:authoring:brush`](../brush/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
