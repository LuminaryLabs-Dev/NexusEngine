<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Cargo · `n:simulation:economy:cargo`

Own portable cargo inventory, carrying, condition, deposits, and quota state.

Parent   [`n:simulation:economy`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:economy:cargo cargo-manifest-kit` from the checkout root. Look for `createCargoManifestKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-economy-operations.mjs](../../tests/restored-economy-operations.mjs)

Public entry   `nexusengine/domains/simulation/economy/cargo`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`cargo-manifest-kit`](kits/cargo-manifest-kit/index.js) | `createCargoManifestKit` from `nexusengine/domains/simulation/economy/cargo` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `cargoManifest.advance` from `cargo-manifest-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — economy account mutation, transfer policy, vehicle movement.
<!-- End generated domain guide. -->
