<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Publishing Export · `n:authoring:publishing:export`

Own canonical publishing export operations, default providers, diagnostics and source-safe lifecycle.

Parent   [`n:authoring:publishing`](../README.md)   ·   [Authoring exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:publishing:export authoring-export-registry-kit` from the checkout root. Look for `createAuthoringExportRegistryKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-consolidation.mjs](../../../../../tests/core-domains/core-authoring-consolidation.mjs), [core-authoring-io-safety.mjs](../../../../../tests/core-domains/core-authoring-io-safety.mjs), [core-authoring-roundtrip.mjs](../../../../../tests/core-domains/core-authoring-roundtrip.mjs)

This address has no same-name package export. Follow [`n:authoring:publishing`](../README.md) or a listed Kit import.

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-export-registry-kit`](kits/authoring-export-registry-kit/index.js) | `createAuthoringExportRegistryKit` from `nexusengine/domains/authoring/publishing/export/export-registry` | `n:authoring:publishing` |
| [`authoring-export-capability-kit`](kits/authoring-export-capability-kit/index.js) | `createAuthoringExportCapabilityKit` from `nexusengine/domains/authoring/publishing/export/export-capability` | `authoring:export-registry` |
| [`authoring-export-validation-kit`](kits/authoring-export-validation-kit/index.js) | `createAuthoringExportValidationKit` from `nexusengine/domains/authoring/publishing/export/export-validation` | `authoring:export-registry` |
| [`authoring-export-receipt-kit`](kits/authoring-export-receipt-kit/index.js) | `createAuthoringExportReceiptKit` from `nexusengine/domains/authoring/publishing/export/export-receipt` | `n:authoring:project` |
| [`authoring-export-service-kit`](kits/authoring-export-service-kit/index.js) | `createAuthoringExportServiceKit` from `nexusengine/domains/authoring/publishing/export/export-service` | `authoring:export-capability`, `authoring:export-receipt`, `authoring:export-registry`, `authoring:export-validation` |

If installation reports `n:authoring:publishing` missing, check the provider in [`n:authoring:publishing`](../README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — Editor-specific presentation, duplicate editable source authority, runtime simulation.
<!-- End generated domain guide. -->
