<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Importing · `n:authoring:importing`

Own canonical importing operations, default providers, diagnostics and source-safe lifecycle.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:importing authoring-import-registry-kit` from the checkout root. Look for `createAuthoringImportRegistryKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-consolidation.mjs](../../../../tests/core-domains/core-authoring-consolidation.mjs), [core-authoring-io-safety.mjs](../../../../tests/core-domains/core-authoring-io-safety.mjs), [core-authoring-roundtrip.mjs](../../../../tests/core-domains/core-authoring-roundtrip.mjs)

This address has no same-name package export. Follow [`n:authoring`](../README.md) or a listed Kit import.

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-import-registry-kit`](kits/authoring-import-registry-kit/index.js) | `createAuthoringImportRegistryKit` from `nexusengine/domains/authoring/importing/import-registry` | `n:authoring:project` |
| [`authoring-import-validation-kit`](kits/authoring-import-validation-kit/index.js) | `createAuthoringImportValidationKit` from `nexusengine/domains/authoring/importing/import-validation` | `n:authoring:project` |
| [`authoring-import-commit-kit`](kits/authoring-import-commit-kit/index.js) | `createAuthoringImportCommitKit` from `nexusengine/domains/authoring/importing/import-commit` | `n:authoring:project` |
| [`authoring-import-service-kit`](kits/authoring-import-service-kit/index.js) | `createAuthoringImportServiceKit` from `nexusengine/domains/authoring/importing/import-service` | `authoring:import-commit`, `authoring:import-registry`, `authoring:import-validation` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — Editor-specific presentation, duplicate editable source authority, runtime simulation.
<!-- End generated domain guide. -->
