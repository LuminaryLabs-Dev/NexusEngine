# Simulation Domain

Generated from the Domain manifest and docs/guide/domain-usage.json. Do not edit directly.

- Path: `n:simulation`
- Status: `stable-candidate`
- Registry SHA-256: `282a6b2fc87185a80b7a0ef95ded85a69525336867d999dd8badf9a8f8f3921d`
- Public entry: `nexusengine/domains/simulation`

## Try it

Pay once to open a mill, then let one production cycle update its account.

From the checkout root after [setup](../../../README.md#start-here), run the [example](tests/restored-integration-adapters.mjs).

```bash
node src/core-domains/simulation/tests/restored-integration-adapters.mjs
```

Pass the `open-mill` lifecycle receipt to the economy adapter twice with the same operation ID. Apply it to the facility through its own adapter, advance one second and pass the production receipt back to Economy.

**Expected result**   Cash changes from 20 to 17 on opening. Replaying the payment leaves the account snapshot unchanged. Output of four and upkeep of one bring cash back to 20.

**If it fails**   If the mill opens without the expected balance, inspect the receipt each adapter consumed. Reusing a payment ID for changed content must fail.

Continue to [`n:simulation:economy:accounts`](economy/accounts/README.md) or [choose another job](../../../docs/guide/generated/domain-usage.md).

## Responsibility

Own deterministic simulation objectives, resources, hazards, pressure, checkpoints, timers, and resolution contracts.

## Owns

- hazards
- objectives
- resolution receipts
- resources
- simulation state
- timers

## Does Not Own

- game balance presets
- input
- physical backend
- rendering

## Subdomains

| Path | Responsibility |
| --- | --- |
| [`n:simulation:physics`](physics/README.md) | Adapt legacy simulation descriptors and queries to validated Physics providers. |
| [`n:simulation:physics:articulated`](physics/articulated-dynamics-domain/README.md) | Own articulated body topology, joint dynamics inputs, and backend-neutral articulation state. |
| [`n:simulation:motion`](motion/README.md) | Own intent-to-motion descriptors, movement modes, trajectories, velocity state, movement policies, and deterministic pose solving. |
| [`n:simulation:motion:articulated`](motion/articulated-motion-domain/README.md) | Own target poses, joint limits, articulation motion plans, and drive requests. |
| [`n:simulation:particles`](particles/README.md) | Own portable particle state, emission, fixed ticks and nested activation. |
| [`n:simulation:motion:locomotion`](motion/locomotion/README.md) | Own deterministic action-to-motion intent and locomotion frame calculation. |
| [`n:simulation:motion:vehicle`](motion/vehicle/README.md) | Own deterministic vehicle movement, boost, bounds, and impact frames. |
| [`n:simulation:physics:world-contact`](physics/world-contact/README.md) | Own portable world-contact resolution and correction records. |
| [`n:simulation:recovery`](recovery/README.md) | Own portable subject recovery records and deterministic recovery state. |
| [`n:simulation:recovery:soft-respawn`](recovery/soft-respawn/README.md) | Own exact-once portable subject recovery records. |
| [`n:simulation:economy`](economy/README.md) | Own portable economic account and cargo state primitives. |
| [`n:simulation:economy:accounts`](economy/accounts/README.md) | Own finite account balances and economy transaction records. |
| [`n:simulation:economy:cargo`](economy/cargo/README.md) | Own portable cargo inventory, carrying, condition, deposits, and quota state. |
| [`n:simulation:operations`](operations/README.md) | Own portable facility, occupant, and transport operation primitives. |
| [`n:simulation:operations:facility`](operations/facility/README.md) | Own deterministic facility capacity, condition, status, cycles, and operation receipts. |
| [`n:simulation:operations:occupant-flow`](operations/occupant-flow/README.md) | Own deterministic occupant spawning, patience, service, and abandonment state. |
| [`n:simulation:operations:transport-route`](operations/transport-route/README.md) | Own deterministic transport stops, carriers, capacity, travel, and arrival receipts. |
| [`n:simulation:hazard-field`](hazard-field/README.md) | Own deterministic bounded hazard state, spawning, motion, and collision queries. |
| [`n:simulation:pursuit-pressure`](pursuit-pressure/README.md) | Own coherent pursuit distance, warning bands, caught state, recovery, and transition history. |
| [`n:simulation:progression`](progression/README.md) | Own portable progression capability and lifecycle ownership boundaries. |
| [`n:simulation:progression:lifecycle`](progression/lifecycle/README.md) | Own prerequisite-gated lifecycle timing, completion, and portable effect descriptors. |

## Atomic Kits

| Kit | Import | Responsibility |
| --- | --- | --- |
| `simulation-state-kit` | `nexusengine/domains/simulation/runtime` | Manage deterministic simulation objectives, resources, hazards, timers, and resolution receipts. |
| `simulation-physics-contract-kit` | `nexusengine/domains/simulation/physics` | Adapt simulation descriptors and queries to the canonical Physics provider contract. |
| `articulated-physics-kit` | `nexusengine/domains/simulation/physics/articulated` | Manage backend-neutral articulated body topology and joint dynamics state. |
| `motion-contract-kit` | `nexusengine/domains/simulation/motion` | Manage intent-to-motion descriptors, trajectories, velocity state, and movement policies. |
| `two-bone-ik-kit` | `nexusengine/domains/simulation/motion/two-bone-ik` | Solve deterministic two-bone inverse-kinematics poses. |
| `articulated-motion-kit` | `nexusengine/domains/simulation/motion/articulated` | Create target poses, joint limits, articulation plans, and drive requests. |
| `articulated-motion-drive-adapter-kit` | `nexusengine/domains/simulation/adapters/articulated-drive` | Translate articulated motion plans into backend-neutral physics drive requests. |
| `particle-system-kit` | `nexusengine/domains/simulation/particles` | Own deterministic particle life, nested effect instances and tick-triggered events. |
| `action-locomotion-kit` | `nexusengine/domains/simulation/motion/locomotion` | Convert action commands into deterministic renderer-neutral Motion intents and locomotion frames. |
| `vehicle-dynamics-kit` | `nexusengine/domains/simulation/motion/vehicle` | Advance deterministic vehicle motion, boost, bounds, and impact state without owning surface policy. |
| `world-contact-kit` | `nexusengine/domains/simulation/physics/world-contact` | Resolve portable world contact, slope, impact, stability, and correction records without implementing a physics backend. |
| `soft-respawn-kit` | `nexusengine/domains/simulation/recovery/soft-respawn` | Produce exact-once coherent subject recovery records at configured portable points. |
| `economy-account-kit` | `nexusengine/domains/simulation/economy/accounts` | Own finite account balances and exact-once portable economy transaction records. |
| `cargo-manifest-kit` | `nexusengine/domains/simulation/economy/cargo` | Own portable cargo inventory, capacity, condition, pickup, deposit, and quota state. |
| `facility-operations-kit` | `nexusengine/domains/simulation/operations/facility` | Own deterministic facility capacity, condition, status, cycle, and portable output receipts. |
| `occupant-flow-kit` | `nexusengine/domains/simulation/operations/occupant-flow` | Own deterministic occupant spawning, patience, service, and abandonment state. |
| `transport-route-kit` | `nexusengine/domains/simulation/operations/transport-route` | Own deterministic stops, carriers, capacity, calls, travel progress, and arrival receipts. |
| `hazard-field-kit` | `nexusengine/domains/simulation/hazard-field` | Own deterministic bounded hazards, verified spawn identities, motion, and read-only collision queries. |
| `pursuit-pressure-kit` | `nexusengine/domains/simulation/pursuit-pressure` | Own coherent pursuit distance, warning bands, caught state, recovery, and transition history. |
| `lifecycle-progression-kit` | `nexusengine/domains/simulation/progression/lifecycle` | Own prerequisite-gated lifecycle start, timing, completion, and portable effect descriptors. |
| `locomotion-contact-response-adapter-kit` | `nexusengine/domains/simulation/adapters/locomotion-contact-response` | Translate Locomotion frames and World Contact results into corrected Motion frames without owning either state. |
| `vehicle-water-response-adapter-kit` | `nexusengine/domains/simulation/adapters/vehicle-water-response` | Translate Vehicle state and Water Surface queries into portable drag, current, and buoyancy responses. |
| `lifecycle-economy-adapter-kit` | `nexusengine/domains/simulation/adapters/lifecycle-economy` | Translate accepted Lifecycle costs and Economy effects into exact-once Economy transactions. |
| `lifecycle-facility-adapter-kit` | `nexusengine/domains/simulation/adapters/lifecycle-facility` | Translate accepted Lifecycle facility effects into exact-once Facility Operations commands. |
| `facility-economy-adapter-kit` | `nexusengine/domains/simulation/adapters/facility-economy` | Translate Facility output and upkeep receipts into exact-once Economy transactions. |

## Lifecycle

- Duplicate install: Return the installed Simulation API without duplicate state or systems.
- Snapshot: Serialize Simulation state and descriptors.
- Reset: Restore the configured Simulation baseline.

## Public entry points

- Required tokens — `n:runtime:realtime`
- Optional tokens — None declared
- Contract evidence — [core-simulation-kit-smoke.mjs](../../../tests/core-kits/core-simulation-kit-smoke.mjs), [core-simulation-resolution-smoke.mjs](../../../tests/core-kits/core-simulation-resolution-smoke.mjs)

| Kit | Public export | Requires |
| --- | --- | --- |
| [`simulation-state-kit`](kits/simulation-kit/index.js) | `createSimulationKit` from `nexusengine/domains/simulation/runtime` | `n:runtime:realtime` |

If installation reports `n:runtime:realtime` missing, check the provider in [`n:runtime:realtime`](../runtime/realtime/README.md) before changing the consumer.

For a Sequence, inspect `simulation.countdown` from `simulation-state-kit`. Match its ports before binding a step.

- Inputs — `remaining (number)`, `dt (number)`, `running (boolean)`
- Optional inputs — None declared
- Outputs — `remaining (number)`, `expired (boolean)`

Inspect the [operation catalog](../../../docs/generated/NEXUS-OPERATIONS.json) for all ports. Check `engine.n.sequence.discoverOperations()` on the receiving engine before using a runtime operation.
