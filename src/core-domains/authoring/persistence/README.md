<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Authoring Persistence · `n:authoring:persistence`

Own canonical persistence operations, default providers, diagnostics and source-safe lifecycle.

[Authoring exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:authoring:persistence authoring-project-package-kit` from the checkout root. Look for `createAuthoringProjectPackageKit` and its public entry.

- Required tokens — `n:authoring:project`
- Optional tokens — None declared
- Contract evidence — [core-authoring-consolidation.mjs](../../../../tests/core-domains/core-authoring-consolidation.mjs), [core-authoring-io-safety.mjs](../../../../tests/core-domains/core-authoring-io-safety.mjs), [core-authoring-roundtrip.mjs](../../../../tests/core-domains/core-authoring-roundtrip.mjs)

This address has no same-name package export. Follow [`n:authoring`](../README.md) or a listed Kit import.

| Kit | Public export | Requires |
| --- | --- | --- |
| [`authoring-project-package-kit`](kits/authoring-project-package-kit/index.js) | `createAuthoringProjectPackageKit` from `nexusengine/domains/authoring/persistence/project-package` | `n:authoring:project` |
| [`authoring-storage-provider-registry-kit`](kits/authoring-storage-provider-registry-kit/index.js) | `createAuthoringStorageProviderRegistryKit` from `nexusengine/domains/authoring/persistence/storage-provider-registry` | `n:authoring:project` |
| [`authoring-save-kit`](kits/authoring-save-kit/index.js) | `createAuthoringSaveKit` from `nexusengine/domains/authoring/persistence/save` | `authoring:project-package`, `authoring:storage-provider-registry` |
| [`authoring-load-kit`](kits/authoring-load-kit/index.js) | `createAuthoringLoadKit` from `nexusengine/domains/authoring/persistence/load` | `authoring:project-package`, `authoring:storage-provider-registry` |
| [`authoring-persistence-service-kit`](kits/authoring-persistence-service-kit/index.js) | `createAuthoringPersistenceServiceKit` from `nexusengine/domains/authoring/persistence/persistence-service` | `authoring:load`, `authoring:save` |

If installation reports `n:authoring:project` missing, check the provider in [`n:authoring:project`](../project/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — Editor-specific presentation, duplicate editable source authority, runtime simulation.
<!-- End generated domain guide. -->
