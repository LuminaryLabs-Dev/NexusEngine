<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Proof · `n:build:proof`

Own project immutability, runtime parity, and target validation evidence.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:proof project-immutability-kit` from the checkout root. Look for `createProjectImmutabilityKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/proof`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`project-immutability-kit`](kits/project-immutability-kit/index.js) | `createProjectImmutabilityKit` from `nexusengine/domains/build/proof/project-immutability` | `n:build:source` |
| [`cross-runtime-parity-kit`](kits/cross-runtime-parity-kit/index.js) | `createCrossRuntimeParityKit` from `nexusengine/domains/build/proof/cross-runtime-parity` | `n:build:proof` |
| [`target-validation-kit`](kits/target-validation-kit/index.js) | `createTargetValidationKit` from `nexusengine/domains/build/proof/target-validation` | `n:build:proof` |

If installation reports `n:build:source` missing, check the provider in [`n:build:source`](../source/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
