<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Physics Provider · `n:physics:provider`

Discover and select host providers and recover compatible checkpoints.

[Physics exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:physics:provider physics-provider-capability-kit` from the checkout root. Look for `createPhysicsProviderCapabilityKit` and its public entry.

- Required tokens — `n:physics`
- Optional tokens — None declared
- Contract evidence — [core-physics-qualification-public.mjs](../../../../tests/core-domains/core-physics-qualification-public.mjs)

Public entry   `nexusengine/domains/physics/provider`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`physics-provider-capability-kit`](kits/physics-provider-capability-kit/index.js) | `createPhysicsProviderCapabilityKit` from `nexusengine/domains/physics/provider/physics-provider-capability` | None declared |
| [`physics-provider-selection-kit`](kits/physics-provider-selection-kit/index.js) | `createPhysicsProviderSelectionKit` from `nexusengine/domains/physics/provider/physics-provider-selection` | None declared |
| [`physics-provider-health-kit`](kits/physics-provider-health-kit/index.js) | `createPhysicsProviderHealthKit` from `nexusengine/domains/physics/provider/physics-provider-health` | None declared |
| [`physics-provider-registry-kit`](kits/physics-provider-registry-kit/index.js) | `createPhysicsProviderRegistryKit` from `nexusengine/domains/physics/provider/physics-provider-registry` | None declared |
| [`physics-provider-fallback-kit`](kits/physics-provider-fallback-kit/index.js) | `createPhysicsProviderFallbackKit` from `nexusengine/domains/physics/provider/physics-provider-fallback` | None declared |

For a Sequence, inspect `physicsProviderCapability.nativeReactions` from `physics-provider-capability-kit`. Match its ports before binding a step.

- Inputs — `profile (data)`, `records (data)`, `frame (data)`
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — external backend ownership, gameplay policy.
<!-- End generated domain guide. -->
