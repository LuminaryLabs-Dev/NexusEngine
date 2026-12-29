<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Rig · `n:authoring:rig`

Own rig authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:rig authoring-rig-service-kit` from the checkout root. Look for `createAuthoringRigServiceKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-surfaces-rig.mjs](../../../../tests/core-domains/core-authoring-surfaces-rig.mjs)

Public entry   `nexusengine/domains/authoring/rig`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-rig-service-kit`](kits/authoring-rig-service-kit/index.js) | `createAuthoringRigServiceKit` from `nexusengine/domains/authoring/rig` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
