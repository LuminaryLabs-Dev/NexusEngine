<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Paint · `n:authoring:paint`

Own paint authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:paint authoring-paint-service-kit` from the checkout root. Look for `createAuthoringPaintServiceKit` and its public entry.

- Required tokens — `n:authoring:brush`, `n:authoring:material`, `n:authoring:mesh`, `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-surfaces-rig.mjs](../../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

Public entry   `nexusengine/domains/authoring/paint`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-paint-service-kit`](kits/authoring-paint-service-kit/index.js) | `createAuthoringPaintServiceKit` from `nexusengine/domains/authoring/paint` | `n:authoring:brush`, `n:authoring:material`, `n:authoring:mesh`, `n:authoring:project` |

If installation reports `n:authoring:brush` missing, check the provider in [`n:authoring:brush`](../brush/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
