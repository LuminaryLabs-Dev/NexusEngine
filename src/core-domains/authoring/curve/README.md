<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Curve · `n:authoring:curve`

Own curve authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:curve authoring-curve-service-kit` from the checkout root. Look for `createAuthoringCurveServiceKit` and its public entry.

- Required tokens — `n:authoring:mesh`, `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-geometry.mjs](../../../../tests/core-domains/core-authoring-geometry.mjs)

Public entry   `nexusengine/domains/authoring/curve`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-curve-service-kit`](kits/authoring-curve-service-kit/index.js) | `createAuthoringCurveServiceKit` from `nexusengine/domains/authoring/curve` | `n:authoring:mesh`, `n:authoring:project` |

If installation reports `n:authoring:mesh` missing, check the provider in [`n:authoring:mesh`](../mesh/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
