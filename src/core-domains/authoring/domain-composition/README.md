<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring DomainComposition · `n:authoring:domain-composition`

Own domain-composition authoring contracts and operations.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:domain-composition authoring-domain-composition-service-kit` from the checkout root. Look for `createAuthoringDomainCompositionServiceKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-integration.mjs](../../../../tests/core-domains/core-authoring-integration.mjs)

Public entry   `nexusengine/domains/authoring/domain-composition`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-domain-composition-service-kit`](kits/authoring-domain-composition-service-kit/index.js) | `createAuthoringDomainCompositionServiceKit` from `nexusengine/domains/authoring/domain-composition` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — platform implementation, runtime playback.
<!-- End generated domain guide. -->
