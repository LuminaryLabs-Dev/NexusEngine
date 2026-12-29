<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Contracts · `n:physics:contracts`

Own portable Physics provider, state, command, event, and query boundary schemas.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:contracts physics-provider-contract-kit` from the checkout root. Look for `createPhysicsProviderContractKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-canonical-domain-contract-smoke.mjs](../../../../tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs)

Public entry   `nexusengine/domains/physics/contracts`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`physics-provider-contract-kit`](kits/physics-provider-contract-kit/index.js) | `createPhysicsProviderContractKit` from `nexusengine/domains/physics/provider-contract` | `n:physics` |
| [`physics-state-schema-kit`](kits/physics-state-schema-kit/index.js) | `createPhysicsStateSchemaKit` from `nexusengine/domains/physics/state-schema` | `n:physics` |
| [`physics-command-schema-kit`](kits/physics-command-schema-kit/index.js) | `createPhysicsCommandSchemaKit` from `nexusengine/domains/physics/command-schema` | `n:physics` |
| [`physics-event-schema-kit`](kits/physics-event-schema-kit/index.js) | `createPhysicsEventSchemaKit` from `nexusengine/domains/physics/event-schema` | `n:physics` |
| [`physics-query-schema-kit`](kits/physics-query-schema-kit/index.js) | `createPhysicsQuerySchemaKit` from `nexusengine/domains/physics/query-schema` | `n:physics` |

If installation reports `n:physics` missing, check the provider in [`n:physics`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsStateSchema.getSchema` from `physics-state-schema-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — body state ownership, collision detection, concrete backend execution, constraint solving.
<!-- End generated domain guide. -->
