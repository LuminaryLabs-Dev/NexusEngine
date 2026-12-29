<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Artifact · `n:build:artifact`

Own content-addressed artifact caches, manifests, integrity, and external output.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:artifact artifact-cache-kit` from the checkout root. Look for `createArtifactCacheKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/artifact`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`artifact-cache-kit`](kits/artifact-cache-kit/index.js) | `createArtifactCacheKit` from `nexusengine/domains/build/artifact/artifact-cache` | `n:build:artifact` |
| [`artifact-manifest-kit`](kits/artifact-manifest-kit/index.js) | `createArtifactManifestKit` from `nexusengine/domains/build/artifact/artifact-manifest` | `n:build` |
| [`artifact-integrity-kit`](kits/artifact-integrity-kit/index.js) | `createArtifactIntegrityKit` from `nexusengine/domains/build/artifact/artifact-integrity` | `n:build:artifact` |
| [`artifact-output-kit`](kits/artifact-output-kit/index.js) | `createArtifactOutputKit` from `nexusengine/domains/build/artifact/artifact-output` | `n:build:artifact` |

If installation reports `n:build:artifact` missing, check the provider in [`n:build:artifact`](README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
