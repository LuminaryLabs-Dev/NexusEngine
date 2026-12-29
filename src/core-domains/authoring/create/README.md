<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Create · `n:authoring:create`

Own canonical create operations, default providers, diagnostics and source-safe lifecycle.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:create authoring-create-service-kit` from the checkout root. Look for `createAuthoringCreateServiceKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-consolidation.mjs](../../../../tests/core-domains/core-authoring-consolidation.mjs), [core-authoring-io-safety.mjs](../../../../tests/core-domains/core-authoring-io-safety.mjs), [core-authoring-roundtrip.mjs](../../../../tests/core-domains/core-authoring-roundtrip.mjs)

This address has no same-name package export. Follow [`n:authoring`](../README.md) or a listed Kit import.

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-create-service-kit`](kits/authoring-create-service-kit/index.js) | `createAuthoringCreateServiceKit` from `nexusengine/domains/authoring/create/create-service` | `n:authoring:project` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — Editor-specific presentation, duplicate editable source authority, runtime simulation.
<!-- End generated domain guide. -->
