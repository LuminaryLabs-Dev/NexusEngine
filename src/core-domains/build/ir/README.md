<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# IR · `n:build:ir`

Own serializable Kit IR, Execution IR, validation, and source lineage maps.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:ir kit-ir-kit` from the checkout root. Look for `createKitIrKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/ir`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`kit-ir-kit`](kits/kit-ir-kit/index.js) | `createKitIrKit` from `nexusengine/domains/build/ir/kit-ir` | `n:build:analysis` |
| [`execution-ir-kit`](kits/execution-ir-kit/index.js) | `createExecutionIrKit` from `nexusengine/domains/build/ir/execution-ir` | `n:build:ir` |
| [`ir-validation-kit`](kits/ir-validation-kit/index.js) | `createIrValidationKit` from `nexusengine/domains/build/ir/ir-validation` | `n:build:ir` |
| [`source-map-kit`](kits/source-map-kit/index.js) | `createSourceMapKit` from `nexusengine/domains/build/ir/source-map` | `n:build:ir` |

If installation reports `n:build:analysis` missing, check the provider in [`n:build:analysis`](../analysis/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
