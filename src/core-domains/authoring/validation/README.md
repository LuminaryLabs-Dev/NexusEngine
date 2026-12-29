<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Validation · `n:authoring:validation`

Own canonical validation operations, default providers, diagnostics and source-safe lifecycle.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:validation authoring-document-validation-kit` from the checkout root. Look for `createAuthoringDocumentValidationKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-consolidation.mjs](../../../../tests/core-domains/core-authoring-consolidation.mjs), [core-authoring-io-safety.mjs](../../../../tests/core-domains/core-authoring-io-safety.mjs), [core-authoring-roundtrip.mjs](../../../../tests/core-domains/core-authoring-roundtrip.mjs)

This address has no same-name package export. Follow [`n:authoring`](../README.md) or a listed Kit import.

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-document-validation-kit`](kits/authoring-document-validation-kit/index.js) | `createAuthoringDocumentValidationKit` from `nexusengine/domains/authoring/validation/document-validation` | `n:authoring:project` |
| [`authoring-project-validation-kit`](kits/authoring-project-validation-kit/index.js) | `createAuthoringProjectValidationKit` from `nexusengine/domains/authoring/validation/project-validation` | `n:authoring:project` |
| [`authoring-delivery-validation-kit`](kits/authoring-delivery-validation-kit/index.js) | `createAuthoringDeliveryValidationKit` from `nexusengine/domains/authoring/validation/delivery-validation` | `n:authoring:publishing` |
| [`authoring-format-validation-kit`](kits/authoring-format-validation-kit/index.js) | `createAuthoringFormatValidationKit` from `nexusengine/domains/authoring/validation/format-validation` | `n:authoring:publishing:export` |
| [`authoring-validation-report-kit`](kits/authoring-validation-report-kit/index.js) | `createAuthoringValidationReportKit` from `nexusengine/domains/authoring/validation/validation-report` | `authoring:delivery-validation`, `authoring:document-validation`, `authoring:format-validation`, `authoring:project-validation` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — Editor-specific presentation, duplicate editable source authority, runtime simulation.
<!-- End generated domain guide. -->
