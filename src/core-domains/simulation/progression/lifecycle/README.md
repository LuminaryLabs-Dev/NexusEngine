<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Lifecycle Progression · `n:simulation:progression:lifecycle`

Own prerequisite-gated lifecycle timing, completion, and portable effect descriptors.

Parent   [`n:simulation:progression`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:progression:lifecycle lifecycle-progression-kit` from the checkout root. Look for `createLifecycleProgressionKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-progression-pressure.mjs](../../tests/restored-progression-pressure.mjs)

Public entry   `nexusengine/domains/simulation/progression/lifecycle`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`lifecycle-progression-kit`](kits/lifecycle-progression-kit/index.js) | `createLifecycleProgressionKit` from `nexusengine/domains/simulation/progression/lifecycle` | `n:simulation` |
| [`lifecycle-economy-adapter-kit`](../../adapters/lifecycle-economy-adapter-kit/index.js) | `createLifecycleEconomyAdapterKit` from `nexusengine/domains/simulation/adapters/lifecycle-economy` | `economy:transaction`, `progression:lifecycle` |
| [`lifecycle-facility-adapter-kit`](../../adapters/lifecycle-facility-adapter-kit/index.js) | `createLifecycleFacilityAdapterKit` from `nexusengine/domains/simulation/adapters/lifecycle-facility` | `operations:facility`, `progression:lifecycle` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../../README.md) before changing the consumer.

For a Sequence, inspect `lifecycleProgression.add` from `lifecycle-progression-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — authored progression tree, economy mutation, facility mutation.
<!-- End generated domain guide. -->
