<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Material · `n:physics:material`

Own portable physical material identity, coefficients, surface classification, and deterministic pair-combine policy.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:material friction-material-kit` from the checkout root. Look for `createFrictionMaterialKit` and its public entry.

- Required tokens — `n:physics`, `physics:command-schema`, `physics:event-schema`, `physics:state-schema`
- Optional tokens — None declared
- Contract evidence — [core-physics-canonical-domain-contract-smoke.mjs](../../../../tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs)

Public entry   `nexusengine/domains/physics/material`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`friction-material-kit`](kits/friction-material-kit/index.js) | `createFrictionMaterialKit` from `nexusengine/domains/physics/material/friction` | `n:physics` |
| [`restitution-material-kit`](kits/restitution-material-kit/index.js) | `createRestitutionMaterialKit` from `nexusengine/domains/physics/material/restitution` | `n:physics` |
| [`density-material-kit`](kits/density-material-kit/index.js) | `createDensityMaterialKit` from `nexusengine/domains/physics/material/density` | `n:physics` |
| [`surface-material-kit`](kits/surface-material-kit/index.js) | `createSurfaceMaterialKit` from `nexusengine/domains/physics/material/surface` | `n:physics` |
| [`material-combine-policy-kit`](kits/material-combine-policy-kit/index.js) | `createMaterialCombinePolicyKit` from `nexusengine/domains/physics/material/combine-policy` | `n:physics`, `physics:friction-material`, `physics:restitution-material` |
| [`physics-material-kit`](kits/physics-material-kit/index.js) | `createPhysicsMaterialKit` from `nexusengine/domains/physics/material/registry` | `n:physics`, `physics:command-schema`, `physics:density-material`, `physics:event-schema`, `physics:friction-material`, `physics:material-combine-policy`, `physics:restitution-material`, `physics:state-schema`, `physics:surface-material` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsFrictionMaterial.inspect` from `friction-material-kit`. Match its ports before binding a step.

- Inputs — `input (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored audio or effects, body or collider state, concrete provider execution, contact generation or solving, visual materials, shaders, or textures.
<!-- End generated domain guide. -->
