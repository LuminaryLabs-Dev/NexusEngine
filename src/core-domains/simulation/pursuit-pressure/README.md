<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Pursuit Pressure · `n:simulation:pursuit-pressure`

Own coherent pursuit distance, warning bands, caught state, recovery, and transition history.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:pursuit-pressure pursuit-pressure-kit` from the checkout root. Look for `createPursuitPressureKit` and its public entry.

- Required tokens — `n:simulation`
- Optional tokens — None declared
- Contract evidence — [restored-progression-pressure.mjs](../tests/restored-progression-pressure.mjs)

Public entry   `nexusengine/domains/simulation/pursuit-pressure`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`pursuit-pressure-kit`](kits/pursuit-pressure-kit/index.js) | `createPursuitPressureKit` from `nexusengine/domains/simulation/pursuit-pressure` | `n:simulation` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../README.md) before changing the consumer.

For a Sequence, inspect `pursuitPressure.adjust` from `pursuit-pressure-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — `command (data)`
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — game fail state, presentation alerts, pursuer movement.
<!-- End generated domain guide. -->
