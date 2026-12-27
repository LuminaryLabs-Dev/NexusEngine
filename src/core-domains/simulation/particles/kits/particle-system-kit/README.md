# Particle System Kit

A single renderer-neutral, deterministic particle state owner in `n:simulation:particles`. It composes existing Spatial expressions and vector math, uses the shared seeded RNG, integrates at a fixed `tickSeconds`, and returns detached layer-ordered frames for a renderer. Physics owns collision queries. The integrator applies the response to particles only.

## Contract

Install Simulation, the procedural Spatial domain, the Spatial vector math kit and this kit. The public path is `nexusengine/domains/simulation/particles`. Call `engine.n.particleSystem.launch({operationId,definition,origin})` and read `frame()` after each logical tick. Each advance resolves scheduled child activations, then contact events (IDs obtained from an external physics query), emission, integration, death, and queues new children for a later tick. Layer is presentation metadata, not execution order. Duplicate command IDs return the same receipt; conflicting content rejects. Budget overflow rejects atomically. `getSnapshot()`, `loadSnapshot()` and `reset()` preserve deterministic state.

A definition has a stable ID, emitters and optional children. An emitter has an ID, layer, start tick, interval, burst count, particle count, lifetime, min/max position and velocity, acceleration, per-tick drag and optional serialized 3D Spatial vector expression. A child has an ID, event (`birth`, `death`, `contact` or `tick`), optional emitter filter, tick offset for tick-triggered routes, positive delay, max activations and a nested definition. The tree is depth/size bounded; every child is a distinct instance with independent particles, seeded randomness and origin. Coordinates use world-space vectors; hosts can also supply contact IDs. GPU resources and final compositing stay with the renderer.

## Composition and playback

Install the particle kit and its Spatial and Simulation dependencies. On a new effect, the first engine tick selects automatic advancement. An explicit advance first selects manual mode. To switch deliberately call control with an operation ID and action auto or manual. Global reset restores the seed and initial clock. Pause, resume and stop apply globally or to one launched instance, including descendants. Simulation owns fixed steps. Realtime delivers launch and control events plus particles.birth, particles.contact and particles.death. Sequence is optional.

Use particle-definition and particle-compose for reusable data. particles.emit offsets the original velocity range. effects.play and particles.launch start live instances. particles.sample runs the same fixed-step integrator in isolation, using the specified seed, tick duration and optional stride. Offline samples are bounded to 10,000 ticks and 100,000 retained particles. References are in examples/kit-integration/WaterSplash.nexus and Volcano.nexus.

Emitter collision accepts up to 64 Physics sphere, capsule or box colliders. Sweeps use radius, bounce, friction and kill. Explicit external IDs remain available. Wind is an additional acceleration vector. The optional neighbors record selects radius, signed strength and a maximum number of candidates per particle within its emitter. The style record carries curves of [normalized age, value] pairs or constants. Render evaluates size, color, opacity, rotation, spin, stretch, texture frames and material parameters. A trail stores a bounded history for ribbon geometry.

## Proof

`node --test src/core-domains/simulation/tests/particle-system.mjs` exercises deterministic replay, simultaneous instances, nested Factory receipts, birth/death/tick/contact routes, bounded rollback, layer ordering and the existing Render particle evaluator. This proves a portable CPU implementation and render handoff, not GPU parity or a finished visual editor.
