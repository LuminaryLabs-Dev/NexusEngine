<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Source · `n:build:source`

Own read-only project source, immutable dependency identities, content caches, fingerprints, and module graphs.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:source project-source-kit` from the checkout root. Look for `createProjectSourceKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/source`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`project-source-kit`](kits/project-source-kit/index.js) | `createProjectSourceKit` from `nexusengine/domains/build/source/project-source` | None declared |
| [`source-fingerprint-kit`](kits/source-fingerprint-kit/index.js) | `createSourceFingerprintKit` from `nexusengine/domains/build/source/source-fingerprint` | `n:build:source` |
| [`dependency-source-kit`](kits/dependency-source-kit/index.js) | `createDependencySourceKit` from `nexusengine/domains/build/source/dependency-source` | `n:build:source` |
| [`source-cache-kit`](kits/source-cache-kit/index.js) | `createSourceCacheKit` from `nexusengine/domains/build/source/source-cache` | `n:build:source` |
| [`module-graph-kit`](kits/module-graph-kit/index.js) | `createModuleGraphKit` from `nexusengine/domains/build/source/module-graph` | `n:build:source` |

If installation reports `n:build:source` missing, check the provider in [`n:build:source`](README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
