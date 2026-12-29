<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Brush · `n:authoring:brush`

Own brush authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:brush authoring-brush-service-kit` from the checkout root. Look for `createAuthoringBrushServiceKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-geometry.mjs](../../../../tests/core-domains/core-authoring-geometry.mjs), [core-authoring-surfaces-rig.mjs](../../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

Public entry   `nexusengine/domains/authoring/brush`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-brush-service-kit`](kits/authoring-brush-service-kit/index.js) | `createAuthoringBrushServiceKit` from `nexusengine/domains/authoring/brush` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
