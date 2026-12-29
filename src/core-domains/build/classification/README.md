<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Classification · `n:build:classification`

Own whole-Kit portability, capability resolution, and fallback selection.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:classification portability-classifier-kit` from the checkout root. Look for `createPortabilityClassifierKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/classification`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`portability-classifier-kit`](kits/portability-classifier-kit/index.js) | `createPortabilityClassifierKit` from `nexusengine/domains/build/classification/portability-classifier` | `n:build:ir` |
| [`capability-resolution-kit`](kits/capability-resolution-kit/index.js) | `createCapabilityResolutionKit` from `nexusengine/domains/build/classification/capability-resolution` | `n:build:classification` |
| [`fallback-selection-kit`](kits/fallback-selection-kit/index.js) | `createFallbackSelectionKit` from `nexusengine/domains/build/classification/fallback-selection` | `n:build:classification` |

If installation reports `n:build:ir` missing, check the provider in [`n:build:ir`](../ir/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
