# Particle System Kit

A single renderer-neutral, deterministic particle state owner in `n:simulation:particles`. It composes existing Spatial expressions and vector math, uses the shared seeded RNG, integrates at a fixed `tickSeconds`, and returns detached layer-ordered frames for a renderer. It does not create GPU resources or simulate rigid-body contacts.

## Contract

Install Simulation, the procedural Spatial domain, the Spatial vector math kit and this kit. The public path is `nexusengine/domains/simulation/particles`. Use `engine.n.particleSystem.launch({operationId,definition,origin})`, followed by `advance({operationId,contacts:[]})` once per logical tick, then `frame()`. Each advance resolves scheduled child activations, then contact events (IDs obtained from an external physics query), emission, integration, death, and queues new children for a later tick. Layer is presentation metadata, not execution order. Duplicate command IDs return the same receipt; conflicting content rejects. Budget overflow rejects atomically. `getSnapshot()`, `loadSnapshot()` and `reset()` preserve deterministic state.

A definition has a stable ID, emitters and optional children. An emitter has an ID, layer, start tick, interval, burst count, particle count, lifetime, min/max position and velocity, acceleration, per-tick drag and optional serialized 3D Spatial vector expression. A child has an ID, event (`birth`, `death`, `contact` or `tick`), optional emitter filter, tick offset for tick-triggered routes, positive delay, max activations and a nested definition. The tree is depth/size bounded; every child is a distinct instance with independent particles, seeded randomness and origin. Coordinates use world-space vectors; the caller converts physics contact hits to live particle IDs. Collision response, color/opacity curves, GPU acceleration and compositing are deliberately not new responsibilities here.

## Factory

The two pure capabilities `createParticleDefinitionOperation()` and `createParticleCompositionOperation()` normalize and assemble data-only descriptions. Register these in the existing Factory host resolver; see `examples/factories/particles/particle-leaf.nexus` and `particle-parent.nexus`. A parent producer can bind a child producer's definition into a typed trigger and reproduce its receipt. Launch the resulting definition multiple times without sharing mutable state. To combine multiple children, chain the composition operation; nested activation is then handled by Simulation, not by Factory.

## Proof

`node --test src/core-domains/simulation/tests/particle-system.mjs` exercises deterministic replay, simultaneous instances, nested Factory receipts, birth/death/tick/contact routes, bounded rollback, layer ordering and the existing Render particle evaluator. This proves a portable CPU implementation and render handoff, not GPU parity or a finished visual editor.
