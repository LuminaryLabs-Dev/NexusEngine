# Material Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:material`
- Status: `stable-candidate`
- Registry SHA-256: `25656aee71a755bedf45c4e8038917ae38ba5e915eb842a7afbe93f4a96b4f2c`
- Public entry: `nexusengine/domains/material`

## Try it

Reuse a terrain material at distance with fewer texture samples.

From the checkout root after [setup](../../../README.md#start-here), run the [example](../../../tests/core-kits/core-graphics-procedural-material-smoke.mjs).

```bash
node tests/core-kits/core-graphics-procedural-material-smoke.mjs
```

Trace the `terrain` assignment through `resolveProceduralMaterialAssignment` with `lodId` set to `far`. Compare the available channels in the two quality tiers.

**Expected result**   The far assignment resolves to `low`, with only `baseColor`. The valid descriptor passes, while an assignment that names a missing family fails validation.

**If it fails**   If the far view loses a required channel, inspect `qualityByLod` and the selected tier before regenerating the texture atlas.

Continue to [`n:lighting`](../lighting/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own visual material descriptions, parameters, instances, portable execution bindings and validation.

## Owns

- Own visual material descriptions, parameters, instances, portable execution bindings and validation.

## Does Not Own

- application presets
- provider handles
- renderer execution

## Subdomains

None.

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `material-contract-kit` | `nexusengine/domains/material/contract` | Define the canonical backend-neutral Render Material execution boundary. |
| `material-binding-kit` | `nexusengine/domains/material/binding` | Map portable Material slots to one exact Shader program interface. |
| `material-parameter-kit` | `nexusengine/domains/material/parameter` | Own typed portable values for exact Material parameter slots. |
| `texture-binding-kit` | `nexusengine/domains/material/texture-binding` | Bind exact resident Texture views and subresources to Material slots. |
| `sampler-binding-kit` | `nexusengine/domains/material/sampler-binding` | Own portable sampler state for exact Material sampler slots. |
| `material-instance-kit` | `nexusengine/domains/material/instance` | Compose one complete portable Material execution instance from exact bindings. |
| `material-variant-kit` | `nexusengine/domains/material/variant` | Resolve an exact Shader variant and complete Material binding override set. |
| `material-validation-kit` | `nexusengine/domains/material/validation` | Prove one Material target against exact completed Shader compile and reflection records. |
| `material-cache-kit` | `nexusengine/domains/material/cache` | Link current Material validation to an exact resident material Render Resource. |
| `material-descriptor-kit` | `nexusengine/domains/material/descriptions` | Own portable material descriptions. |

## Lifecycle

- Duplicate install: Return the installed Material API without duplicate state or systems.
- Snapshot: Serialize Material state and descriptors.
- Reset: Restore the configured Material baseline.

## Public entry points

- Required tokens — `n:render:shader`, `n:render:texture`
- Optional tokens — None declared
- Contract evidence — [core-graphics-domain-smoke.mjs](../../../tests/core-domains/core-graphics-domain-smoke.mjs), [core-graphics-kit-smoke.mjs](../../../tests/core-kits/core-graphics-kit-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`material-contract-kit`](kits/material-contract-kit/index.js) | `createMaterialContractKit` from `nexusengine/domains/material/contract` | `n:render` |
| [`material-binding-kit`](kits/material-binding-kit/index.js) | `createMaterialBindingKit` from `nexusengine/domains/material/binding` | `n:material`, `render:material-contract`, `render:shader-program` |
| [`material-parameter-kit`](kits/material-parameter-kit/index.js) | `createMaterialParameterKit` from `nexusengine/domains/material/parameter` | `n:material`, `render:material-binding` |
| [`texture-binding-kit`](kits/texture-binding-kit/index.js) | `createTextureBindingKit` from `nexusengine/domains/material/texture-binding` | `n:material`, `render:material-binding`, `render:resource-lifecycle`, `render:texture-2d`, `render:texture-array`, `render:texture-cube`, `render:texture-residency`, `render:texture-resource` |
| [`sampler-binding-kit`](kits/sampler-binding-kit/index.js) | `createSamplerBindingKit` from `nexusengine/domains/material/sampler-binding` | `n:material`, `render:material-binding` |
| [`material-instance-kit`](kits/material-instance-kit/index.js) | `createMaterialInstanceKit` from `nexusengine/domains/material/instance` | `n:material`, `render:material-binding`, `render:material-parameter`, `render:material-sampler-binding`, `render:material-texture-binding` |
| [`material-variant-kit`](kits/material-variant-kit/index.js) | `createMaterialVariantKit` from `nexusengine/domains/material/variant` | `n:material`, `render:material-instance`, `render:shader-variant` |
| [`material-validation-kit`](kits/material-validation-kit/index.js) | `createMaterialValidationKit` from `nexusengine/domains/material/validation` | `n:material`, `render:material-instance`, `render:material-variant`, `render:shader-compile`, `render:shader-reflection` |
| [`material-cache-kit`](kits/material-cache-kit/index.js) | `createMaterialCacheKit` from `nexusengine/domains/material/cache` | `n:material`, `render:material-validation`, `render:resource-identity`, `render:resource-lifecycle` |
| [`material-descriptor-kit`](kits/material-descriptor-kit/index.js) | `createMaterialDescriptorKit` from `nexusengine/domains/material/descriptions` | None declared |

If installation reports `n:render` missing, check the provider in [`n:render`](../render/README.md) before changing the consumer.

For a Sequence, inspect `material.illuminate` from `material-contract-kit`. Match its ports before binding a step.

- Inputs — `target (object)`
- Optional inputs — `trigger (object)`, `emissive (vector3)`
- Outputs — `started (object)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
