<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Sculpt · `n:authoring:sculpt`

Own sculpt authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:sculpt authoring-sculpt-service-kit` from the checkout root. Look for `createAuthoringSculptServiceKit` and its public entry.

- Required tokens — `n:authoring:brush`, `n:authoring:mesh`, `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-geometry.mjs](../../../../tests/core-domains/core-authoring-geometry.mjs)

Public entry   `nexusengine/domains/authoring/sculpt`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-sculpt-service-kit`](kits/authoring-sculpt-service-kit/index.js) | `createAuthoringSculptServiceKit` from `nexusengine/domains/authoring/sculpt` | `n:authoring:brush`, `n:authoring:mesh`, `n:authoring:project` |

If installation reports `n:authoring:brush` missing, check the provider in [`n:authoring:brush`](../brush/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
