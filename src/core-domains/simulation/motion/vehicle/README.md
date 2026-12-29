<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Vehicle Motion · `n:simulation:motion:vehicle`

Own deterministic vehicle movement, boost, bounds, and impact frames.

Parent   [`n:simulation:motion`](../README.md)   ·   [Simulation exercise](../../README.md#try-it)   ·   [All domains](../../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:motion:vehicle vehicle-dynamics-kit` from the checkout root. Look for `createVehicleDynamicsKit` and its public entry.

- Required tokens — `n:simulation:motion`
- Optional tokens — None declared
- Contract evidence — [restored-motion-behaviors.mjs](../../tests/restored-motion-behaviors.mjs)

Public entry   `nexusengine/domains/simulation/motion/vehicle`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`vehicle-dynamics-kit`](kits/vehicle-dynamics-kit/index.js) | `createVehicleDynamicsKit` from `nexusengine/domains/simulation/motion/vehicle` | `n:simulation:motion` |
| [`vehicle-water-response-adapter-kit`](../../adapters/vehicle-water-response-adapter-kit/index.js) | `createVehicleWaterResponseAdapterKit` from `nexusengine/domains/simulation/adapters/vehicle-water-response` | `motion:vehicle-dynamics`, `world:water-query` |

If installation reports `n:simulation:motion` missing, check the provider in [`n:simulation:motion`](../README.md) before changing the consumer.

For a Sequence, inspect `vehicleDynamics.getFrame` from `vehicle-dynamics-kit`. Match its ports before binding a step.

- Inputs — None declared
- Optional inputs — None declared
- Outputs — `value (data)`

Inspect the [operation catalog](../../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — input binding, renderer transforms, surface queries, water simulation.
<!-- End generated domain guide. -->
