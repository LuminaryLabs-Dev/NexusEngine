<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->
# Particles · `n:simulation:particles`

Own portable particle state, emission, fixed ticks and nested activation.

[Simulation exercise](../README.md#try-it)   ·   [All domains](../../../../docs/guide/generated/domain-usage.md)

Run `node examples/guide/domain.mjs n:simulation:particles particle-system-kit` from the checkout root. Look for `createParticleSystemKit` and its public entry.

- Required tokens — `n:simulation`, `n:spatial`, `spatial:vector-math`
- Optional tokens — None declared
- Contract evidence — [particle-system.mjs](../tests/particle-system.mjs)

Public entry   `nexusengine/domains/simulation/particles`

| Kit | Public export | Requires |
| --- | --- | --- |
| [`particle-system-kit`](kits/particle-system-kit/index.js) | `createParticleSystemKit` from `nexusengine/domains/simulation/particles` | `n:simulation`, `n:spatial`, `spatial:vector-math` |

If installation reports `n:simulation` missing, check the provider in [`n:simulation`](../README.md) before changing the consumer.

For a Sequence, inspect `particle-compose` from `particle-system-kit`. Match its ports before binding a step.

- Inputs — `base (object)`, `child (object)`, `trigger (object)`
- Optional inputs — None declared
- Outputs — `definition (object)`

Inspect the [operation catalog](../../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.

Outside this domain — GPU ownership, factory scheduling, geometry generation, physics solving, renderer compositing.
<!-- End generated domain guide. -->
