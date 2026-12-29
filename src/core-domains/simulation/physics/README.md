<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Simulation Physics · `n:simulation:physics`

Adapt legacy simulation descriptors and queries to validated Physics providers.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:physics simulation-physics-contract-kit` from the checkout root. Look for `createSimulationPhysicsContractKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [core-physics-domain-smoke.mjs](../../../../tests/core-domains/core-physics-domain-smoke.mjs), [core-physics-provider-smoke.mjs](../../../../tests/core-kits/core-physics-provider-smoke.mjs)

Public entry   `nexusengine/domains/simulation/physics`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`simulation-physics-contract-kit`](kits/physics-kit/catalog-factory.js) | `createSimulationPhysicsContractKit` from `nexusengine/domains/simulation/physics` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../README.md) before changing the consumer.

For a Sequence, inspect `physicsContract.getFrame` from `simulation-physics-contract-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game damage, physics backend implementation, renderer transforms.

| Domain | Responsibility |
| --- | --- |
| [`n:simulation:physics:articulated`](articulated-dynamics-domain/README.md) | Own articulated body topology, joint dynamics inputs, and backend-neutral articulation state. |
| [`n:simulation:physics:world-contact`](world-contact/README.md) | Own portable world-contact resolution and correction records. |
<!-- End generated domain guide. -->
