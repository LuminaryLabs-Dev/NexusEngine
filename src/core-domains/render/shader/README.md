<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Render Shader · `n:render:shader`

Own provider-neutral Shader source lineage, module and program composition, variants, compile state, reflection observations, and semantic cache links.

[Render exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:render:shader shader-contract-kit` from the checkout root. Look for `createShaderContractKit` and its public entry.

- Required tokens — `n:render`, `n:render:contracts`, `n:render:device`, `n:render:resource`, `render:device-capability`, `render:device-queue`, `render:resource-identity`, `render:resource-lifecycle`, `render:shader-schema`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../../tests/core-domains/core-graphics-domain-smoke.mjs)

Public entry   `nexusengine/domains/render/shader`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`shader-contract-kit`](kits/shader-contract-kit/index.js) | `createShaderContractKit` from `nexusengine/domains/render/shader/contract` | `n:render` |
| [`shader-language-kit`](kits/shader-language-kit/index.js) | `createShaderLanguageKit` from `nexusengine/domains/render/shader/language` | `n:render:shader`, `render:shader-contract` |
| [`shader-source-kit`](kits/shader-source-kit/index.js) | `createShaderSourceKit` from `nexusengine/domains/render/shader/source` | `n:render:shader`, `render:shader-language` |
| [`shader-include-kit`](kits/shader-include-kit/index.js) | `createShaderIncludeKit` from `nexusengine/domains/render/shader/include` | `n:render:shader`, `render:shader-language`, `render:shader-source` |
| [`shader-module-kit`](kits/shader-module-kit/index.js) | `createShaderModuleKit` from `nexusengine/domains/render/shader/module` | `n:render:shader`, `render:shader-include`, `render:shader-language`, `render:shader-source` |
| [`shader-program-kit`](kits/shader-program-kit/index.js) | `createShaderProgramKit` from `nexusengine/domains/render/shader/program` | `n:render:shader`, `render:shader-module`, `render:shader-schema` |
| [`shader-variant-kit`](kits/shader-variant-kit/index.js) | `createShaderVariantKit` from `nexusengine/domains/render/shader/variant` | `n:render:shader`, `render:shader-program` |
| [`shader-permutation-kit`](kits/shader-permutation-kit/index.js) | `createShaderPermutationKit` from `nexusengine/domains/render/shader/permutation` | `n:render:shader`, `render:shader-program`, `render:shader-variant` |
| [`shader-error-kit`](kits/shader-error-kit/index.js) | `createShaderErrorKit` from `nexusengine/domains/render/shader/error` | `n:render:shader` |
| [`shader-compile-kit`](kits/shader-compile-kit/index.js) | `createShaderCompileKit` from `nexusengine/domains/render/shader/compile` | `n:render:shader`, `render:device-capability`, `render:device-queue`, `render:shader-error`, `render:shader-include`, `render:shader-language`, `render:shader-module`, `render:shader-program`, `render:shader-source`, `render:shader-variant` |
| [`shader-reflection-kit`](kits/shader-reflection-kit/index.js) | `createShaderReflectionKit` from `nexusengine/domains/render/shader/reflection` | `n:render:shader`, `render:device-capability`, `render:shader-compile`, `render:shader-program`, `render:shader-variant` |
| [`shader-cache-kit`](kits/shader-cache-kit/index.js) | `createShaderCacheKit` from `nexusengine/domains/render/shader/cache` | `n:render:shader`, `render:resource-identity`, `render:resource-lifecycle`, `render:shader-compile`, `render:shader-reflection` |

If installation reports `n:render` missing, check the provider in [`n:render`](../README.md) before changing the consumer.

For a Sequence, inspect `renderShaderLanguages.get` from `shader-language-kit`. Match its ports before binding a step.

- Inputs — `recordId (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — file or network retrieval, material parameter binding, pipeline or frame execution, preprocessor parser compiler or linker execution, provider binaries and GPU program handles, shader authoring policy, source repair.
<!-- End generated domain guide. -->
