<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Analysis · `n:build:analysis`

Own real syntax, type, effect, and dependency analysis for build inputs.

[Build exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:build:analysis javascript-ast-kit` from the checkout root. Look for `createJavascriptAstKit` and its public entry.

- Required tokens — `n:build`
- Optional tokens — None declared
- Contract evidence — [domain-tree.mjs](../tests/domain-tree.mjs), [full-build-loop.mjs](../tests/full-build-loop.mjs)

Public entry   `nexusengine/domains/build/analysis`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`javascript-ast-kit`](kits/javascript-ast-kit/index.js) | `createJavascriptAstKit` from `nexusengine/domains/build/analysis/javascript-ast` | `n:build:source` |
| [`type-analysis-kit`](kits/type-analysis-kit/index.js) | `createTypeAnalysisKit` from `nexusengine/domains/build/analysis/type-analysis` | `n:build:analysis` |
| [`effect-analysis-kit`](kits/effect-analysis-kit/index.js) | `createEffectAnalysisKit` from `nexusengine/domains/build/analysis/effect-analysis` | `n:build:analysis` |
| [`dependency-analysis-kit`](kits/dependency-analysis-kit/index.js) | `createDependencyAnalysisKit` from `nexusengine/domains/build/analysis/dependency-analysis` | `n:build:analysis` |

If installation reports `n:build:source` missing, check the provider in [`n:build:source`](../source/README.md) before changing the consumer.

No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.

Outside this domain — application runtime ownership, authored product behavior, project source mutation.
<!-- End generated domain guide. -->
