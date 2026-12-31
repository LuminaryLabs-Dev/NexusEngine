# Generated Core API Reference

This file is generated from Domain manifest v2 records. Do not edit it directly.

Registry SHA-256: `b19d661305723fe88dd9cc33ad85aa47f72d5878ba4b209c8e8d2ce5e8119a00`

## Domains

| Domain | Parent | Responsibility | Status |
| --- | --- | --- | --- |
| `n:actor` | - | Own neutral embodied actor identity and shared actor references. | stable-candidate |
| `n:actor:creature` | `n:actor` | Own neutral creature embodiment definitions and references. | stable-candidate |
| `n:actor:character` | `n:actor` | Own active embodied character identity and neutral runtime bindings. | stable-candidate |
| `n:actor:player` | `n:actor` | Own neutral player identity, possession, control authority, and spawn generations. | stable-candidate |
| `n:agent` | - | Own product-neutral observation, proposal, decision-cycle, execution receipt, and replay evidence contracts. | stable-candidate |
| `n:agent:worker` | `n:agent` | Own portable worker identity, bounded assignments and result references. | stable-candidate |
| `n:agent:graph` | `n:agent` | Own bounded typed agent-work topology and revisioned atomic graph operations. | stable-candidate |
| `n:agent:goal` | `n:agent` | Own outcome meaning, conditional checks and revision-linked verification over Agent graphs. | stable-candidate |
| `n:agent:decision` | `n:agent` | Own typed judgments, classification questions and evidence-bound proposal selections. | stable-candidate |
| `n:agent:loop` | `n:agent` | Own portable agent-loop composition contracts. | stable-candidate |
| `n:agent:loop:step` | `n:agent:loop` | Own step envelopes and immutable outcome transitions. | stable-candidate |
| `n:agent:loop:control` | `n:agent:loop` | Own per-loop lifecycle and continuation. | stable-candidate |
| `n:agent:loop:coordination` | `n:agent:loop` | Own parent-child relationships and join outcomes. | stable-candidate |
| `n:asset` | - | Own asset identity, manifests, bundles, content-addressed jobs, readiness, and provider contracts. | stable-candidate |
| `n:authoring` | - | Own canonical headless creation, import, editing, validation, persistence and publishing with default format implementations. | stable-candidate |
| `n:authoring:code` | `n:authoring` | Own editable code documents and revision-bound language intelligence contracts. | stable-candidate |
| `n:authoring:code:intelligence` | `n:authoring:code` | Own revision-bound language service requests. | stable-candidate |
| `n:authoring:design` | `n:authoring` | Define layout, intent and reusable scene structures using existing native Authoring operations. | stable-candidate |
| `n:authoring:art` | `n:authoring` | Select modeling approaches and review editable visual assets using existing native Authoring operations. | stable-candidate |
| `n:authoring:interaction` | `n:authoring` | Define interaction behavior and scenario acceptance using existing native Authoring operations. | stable-candidate |
| `n:authoring:craft` | `n:authoring` | Coordinate discipline quality and targeted revision directions using existing native Authoring operations. | stable-candidate |
| `n:authoring:agent` | `n:authoring` | Provide evidence-driven Authoring guidance to goal-bound Workers. | stable-candidate |
| `n:authoring:create` | `n:authoring` | Own canonical create operations, default providers, diagnostics and source-safe lifecycle. | stable-candidate |
| `n:authoring:importing` | `n:authoring` | Own canonical importing operations, default providers, diagnostics and source-safe lifecycle. | stable-candidate |
| `n:authoring:persistence` | `n:authoring` | Own canonical persistence operations, default providers, diagnostics and source-safe lifecycle. | stable-candidate |
| `n:authoring:publishing:export` | `n:authoring:publishing` | Own canonical publishing export operations, default providers, diagnostics and source-safe lifecycle. | stable-candidate |
| `n:authoring:validation` | `n:authoring` | Own canonical validation operations, default providers, diagnostics and source-safe lifecycle. | stable-candidate |
| `n:authoring:modifier` | `n:authoring` | Own modifier authoring contracts and operations. | stable-candidate |
| `n:authoring:publishing` | `n:authoring` | Own publishing authoring contracts and operations. | stable-candidate |
| `n:authoring:sequence` | `n:authoring` | Own sequence authoring contracts and operations. | stable-candidate |
| `n:authoring:domain-composition` | `n:authoring` | Own domain-composition authoring contracts and operations. | stable-candidate |
| `n:authoring:assembly` | `n:authoring` | Own assembly authoring contracts and operations. | stable-candidate |
| `n:authoring:animation` | `n:authoring` | Own animation authoring contracts and operations. | stable-candidate |
| `n:authoring:skin` | `n:authoring` | Own skin authoring contracts and operations. | stable-candidate |
| `n:authoring:rig` | `n:authoring` | Own rig authoring contracts and operations. | stable-candidate |
| `n:authoring:paint` | `n:authoring` | Own paint authoring contracts and operations. | stable-candidate |
| `n:authoring:material` | `n:authoring` | Own material authoring contracts and operations. | stable-candidate |
| `n:authoring:uv` | `n:authoring` | Own uv authoring contracts and operations. | stable-candidate |
| `n:authoring:curve` | `n:authoring` | Own curve authoring contracts and operations. | stable-candidate |
| `n:authoring:sculpt` | `n:authoring` | Own sculpt authoring contracts and operations. | stable-candidate |
| `n:authoring:brush` | `n:authoring` | Own brush authoring contracts and operations. | stable-candidate |
| `n:authoring:workspace` | `n:authoring` | Own workspace authoring contracts and operations. | stable-candidate |
| `n:authoring:project` | `n:authoring` | Own editable project contracts and operations. | stable-candidate |
| `n:authoring:mesh` | `n:authoring` | Own editable mesh contracts and operations. | stable-candidate |
| `n:authoring:editing` | `n:authoring` | Own editable editing contracts and operations. | stable-candidate |
| `n:build` | - | Own isolated build-time source analysis, compilation, toolchains, targets, artifacts, receipts, and proof without entering application runtime composition. | stable-candidate |
| `n:build:source` | `n:build` | Own read-only project source, immutable dependency identities, content caches, fingerprints, and module graphs. | stable-candidate |
| `n:build:analysis` | `n:build` | Own real syntax, type, effect, and dependency analysis for build inputs. | stable-candidate |
| `n:build:ir` | `n:build` | Own serializable Kit IR, Execution IR, validation, and source lineage maps. | stable-candidate |
| `n:build:classification` | `n:build` | Own whole-Kit portability, capability resolution, and fallback selection. | stable-candidate |
| `n:build:orchestration` | `n:build` | Own normalized requests, target sets, deterministic plans, approvals, execution, and receipts. | stable-candidate |
| `n:build:compile` | `n:build` | Own deterministic Rust lowering, JavaScript fallback descriptors, runtime ABI, and native link plans. | stable-candidate |
| `n:build:toolchain` | `n:build` | Own immutable toolchain sources, discovery, approved provisioning, isolated stages, and process execution. | stable-candidate |
| `n:build:target` | `n:build` | Own target registration and target-specific build providers. | stable-candidate |
| `n:build:artifact` | `n:build` | Own content-addressed artifact caches, manifests, integrity, and external output. | stable-candidate |
| `n:build:proof` | `n:build` | Own project immutability, runtime parity, and target validation evidence. | stable-candidate |
| `n:build:target:web-live` | `n:build:target` | Own verified live ESM loading and content-hash browser caching. | stable-candidate |
| `n:build:target:web-static` | `n:build:target` | Own self-contained static Web artifact materialization. | stable-candidate |
| `n:build:target:openxr` | `n:build:target` | Own shared native OpenXR session, input, frame, view, swapchain, and submission contracts. | stable-candidate |
| `n:build:target:android` | `n:build:target` | Own offline Android application packaging and verified deployment. | stable-candidate |
| `n:build:target:android-xr` | `n:build:target` | Own Android ARM64 OpenXR host generation, Gradle packaging, and APK validation. | stable-candidate |
| `n:build:target:pcvr` | `n:build:target` | Own Windows x64 OpenXR host generation, executable packaging, and validation. | stable-candidate |
| `n:build:target:host-native` | `n:build:target` | Own local native and embedded Node contract proof on the build host. | stable-candidate |
| `n:camel` | - | Own bundled Camel execution and browser/native binding to the installed public Nexus API graph. | experimental |
| `n:camera` | - | Own camera targets, smoothing, framing, views, projections and portable camera execution records. | stable-candidate |
| `n:camera:third-person` | `n:camera` | Own renderer-neutral third-person camera follow descriptors. | stable-candidate |
| `n:composition` | - | Own deterministic Domain and Kit discovery, dependency planning, plan identity, and exactly-once apply receipts. | stable-candidate |
| `n:compute` | - | Own portable compute graphs, resource requirements, dispatch intent, executor hosting, and execution-family contracts. | stable-candidate |
| `n:compute:graph` | `n:compute` | Own portable compute topology, dependencies, and deterministic plans. | stable-candidate |
| `n:compute:graph:node` | `n:compute:graph` | Own portable node identity, ports, operations, and requirements. | stable-candidate |
| `n:compute:graph:dependency` | `n:compute:graph` | Own data, control, and barrier dependencies. | stable-candidate |
| `n:compute:graph:plan` | `n:compute:graph` | Own deterministic validation, ordering, partitioning, and batching. | stable-candidate |
| `n:compute:resource` | `n:compute` | Own portable compute resource requirements, access intent, and receipts. | stable-candidate |
| `n:compute:resource:buffer` | `n:compute:resource` | Own portable compute buffer size, usage, and access semantics. | stable-candidate |
| `n:compute:resource:image` | `n:compute:resource` | Own portable compute image format, view, and access semantics. | stable-candidate |
| `n:compute:resource:binding` | `n:compute:resource` | Own portable compute binding slots, layouts, and sets. | stable-candidate |
| `n:compute:dispatch` | `n:compute` | Own provider-neutral execution intent, workgroups, submissions, and receipts. | stable-candidate |
| `n:compute:dispatch:workgroup` | `n:compute:dispatch` | Own portable workgroup shape and count semantics. | stable-candidate |
| `n:compute:host` | `n:compute` | Own compute executor compatibility, deterministic selection, and lifecycle. | stable-candidate |
| `n:compute:host:capability` | `n:compute:host` | Own compute-specific features, limits, requirements, and profiles. | stable-candidate |
| `n:compute:host:selection` | `n:compute:host` | Own deterministic compatibility, preferences, and executor selection. | stable-candidate |
| `n:compute:host:lifecycle` | `n:compute:host` | Own acquisition, readiness, recovery, and release contracts for compute executors. | stable-candidate |
| `n:compute:host:execution` | `n:compute:host` | Own execution-family classification and realization of portable compute work. | stable-candidate |
| `n:compute:host:execution:gpu` | `n:compute:host:execution` | Own GPU-class compute execution semantics over Host GPU resources. | stable-candidate |
| `n:compute:host:execution:gpu:vulkan` | `n:compute:host:execution:gpu` | Own portable Vulkan compute contracts over a Host GPU environment without pretending a browser runtime exists. | stable-candidate |
| `n:compute:host:execution:gpu:opengl` | `n:compute:host:execution:gpu` | Own portable OpenGL compute contracts over a Host GPU environment without pretending a browser runtime exists. | stable-candidate |
| `n:compute:host:execution:cpu` | `n:compute:host:execution` | Own processor-class compute execution and deterministic CPU fallback. | stable-candidate |
| `n:compute:host:execution:cpu:javascript` | `n:compute:host:execution:cpu` | Own JavaScript and Worker execution of portable Compute graphs. | stable-candidate |
| `n:compute:host:execution:cpu:wasm` | `n:compute:host:execution:cpu` | Own WebAssembly compute execution, memory, SIMD, and threading contracts. | stable-candidate |
| `n:compute:host:execution:cpu:native` | `n:compute:host:execution:cpu` | Own native CPU extension contracts for threads, vector execution, and synchronization. | stable-candidate |
| `n:compute:model` | `n:compute` | Own model descriptors, registry and capabilities. | stable-candidate |
| `n:diagnostics` | - | Own renderer-neutral telemetry, health, determinism, performance, replay, and debug evidence descriptors. | stable-candidate |
| `n:harness` | - | Own reusable harness capability composition contracts. | stable-candidate |
| `n:harness:routing` | `n:harness` | Resolve model decisions to registered capabilities without executing them. | stable-candidate |
| `n:host` | - | Own host capability descriptors, fallback contracts, and shared physical execution-environment ownership while keeping backend handles provider-private. | stable-candidate |
| `n:host:gpu` | `n:host` | Own the shared GPU environment, portable physical-resource identity, device lifecycle, cross-consumer readiness, and recovery used by Compute and Render. | stable-candidate |
| `n:host:gpu:capability` | `n:host:gpu` | Own backend-neutral GPU features, limits, profiles, and compatibility requirements. | stable-candidate |
| `n:host:gpu:device` | `n:host:gpu` | Own portable logical GPU device identity and the device lifecycle shared by GPU consumers. | stable-candidate |
| `n:host:gpu:device:adapter` | `n:host:gpu:device` | Own portable adapter discovery and selection semantics. | stable-candidate |
| `n:host:gpu:device:logical-device` | `n:host:gpu:device` | Own logical-device acquisition, identity, generation, and state. | stable-candidate |
| `n:host:gpu:device:queue` | `n:host:gpu:device` | Own portable shared-queue submission ordering and completion receipts. | stable-candidate |
| `n:host:gpu:device:lifecycle` | `n:host:gpu:device` | Own readiness, loss, release, and generation transitions for the shared logical GPU device. | stable-candidate |
| `n:host:gpu:resource` | `n:host:gpu` | Own portable shared GPU-resource identity, usage, revision, residency, references, and lifetime. | stable-candidate |
| `n:host:gpu:synchronization` | `n:host:gpu` | Own engine-level cross-consumer ownership, readiness, transitions, and completion state for shared GPU resources. | stable-candidate |
| `n:host:gpu:recovery` | `n:host:gpu` | Own shared device-loss records, resource invalidation, and restoration coordination. | stable-candidate |
| `n:inference` | - | Own canonical inference requests, execution, results and usage receipts. | stable-candidate |
| `n:inference:provider` | `n:inference` | Own provider identities, deployments, instance admission, selection and failover. | stable-candidate |
| `n:interaction` | - | Own targets, affordances, activation progress, semantic requirements, prompts, and completion results. | stable-candidate |
| `n:interaction:input` | `n:interaction` | Own semantic input actions, axes, contexts, bindings, dead zones, and adapter contracts. | stable-candidate |
| `n:interaction:assistance-target` | `n:interaction` | Own assistance target urgency, attachment, completion, loss, and deterministic selection. | stable-candidate |
| `n:interaction:environmental-affordance` | `n:interaction` | Own portable affordance proximity and activation state. | stable-candidate |
| `n:interaction:request` | `n:interaction` | Own portable request queue and fulfillment boundaries. | stable-candidate |
| `n:interaction:request:queue` | `n:interaction:request` | Own queued request patience, fulfillment, expiry, and effect descriptors. | stable-candidate |
| `n:interaction:request:fulfillment` | `n:interaction:request` | Own spatial request destination, deadline, completion, expiry, and reward state. | stable-candidate |
| `n:interaction:transfer-zone` | `n:interaction` | Own portable transfer-zone acceptance, dwell, capacity, occupancy, and completion state. | stable-candidate |
| `n:lighting` | - | Own portable light definitions, reflection policy, negotiation and observation records. | stable-candidate |
| `n:material` | - | Own visual material descriptions, parameters, instances, portable execution bindings and validation. | stable-candidate |
| `n:mcp` | - | Own opt-in transport-neutral MCP contracts, provider registration, authorization, and protocol dispatch. | stable-candidate |
| `n:network` | - | Own portable transport, session, authority, synchronization, and replication contracts. | stable-candidate |
| `n:network:transport` | `n:network` | Own provider-neutral transport capabilities and portable message channels. | stable-candidate |
| `n:network:multiplayer` | `n:network` | Own the portable multiplayer protocol boundary and deterministic inbound queue contract. | stable-candidate |
| `n:network:multiplayer:session` | `n:network:multiplayer` | Own match identity, peer readiness, and connection phases. | stable-candidate |
| `n:network:multiplayer:authority` | `n:network:multiplayer` | Own host and client roles plus state ownership declarations. | stable-candidate |
| `n:network:multiplayer:tick-sync` | `n:network:multiplayer` | Own deterministic RTT, clock-offset, drift, and remote-tick mapping records. | stable-candidate |
| `n:network:multiplayer:replication` | `n:network:multiplayer` | Own sequence numbers, acknowledgements, input frames, and snapshot envelopes. | stable-candidate |
| `n:object` | - | Own renderer-neutral object identity, intrinsic geometry meaning, fidelity, vegetation identity, and placement. | stable-candidate |
| `n:object:shape` | `n:object` | Own source and derived geometric shapes, provider jobs, qualification, and fallback. | stable-candidate |
| `n:object:fidelity` | `n:object` | Own valid object forms, fidelity packages, readiness, and contextual adaptation. | stable-candidate |
| `n:object:vegetation` | `n:object` | Own rooted plant species, instances, lifecycle, and deterministic variation. | stable-candidate |
| `n:object:vegetation:tree` | `n:object:vegetation` | Own deterministic tree structure, canopy, growth, and fidelity descriptors. | stable-candidate |
| `n:object:vegetation:foliage` | `n:object:vegetation` | Own deterministic foliage structure and descriptors. | stable-candidate |
| `n:object:vegetation:ecology` | `n:object:vegetation` | Own deterministic vegetation suitability scoring and species selection. | stable-candidate |
| `n:object:placement` | `n:object` | Own deterministic placement transforms, grounding, alignment, fit, and validation receipts. | stable-candidate |
| `n:physics` | - | Own the canonical backend-neutral Physics boundary and compose its atomic capability subdomains. | stable-candidate |
| `n:physics:diagnostics` | `n:physics` | Report bounded evidence without feeding telemetry into solver state. | stable-candidate |
| `n:physics:provider` | `n:physics` | Discover and select host providers and recover compatible checkpoints. | stable-candidate |
| `n:physics:articulation` | `n:physics` | Resolve rig ownership, projected joint controls and inverse dynamics. | stable-candidate |
| `n:physics:recovery` | `n:physics` | Isolate invalid frames and apply approved recovery with stable identity. | stable-candidate |
| `n:physics:determinism` | `n:physics` | Record deterministic inputs, compare replay and restore participating owners. | stable-candidate |
| `n:physics:execution` | `n:physics` | Schedule one bounded, ordered set of mixed solver jobs per frame. | stable-candidate |
| `n:physics:integration` | `n:physics` | Bind World and Simulation inputs and publish committed Physics frames. | stable-candidate |
| `n:physics:contracts` | `n:physics` | Own portable Physics provider, state, command, event, and query boundary schemas. | stable-candidate |
| `n:physics:lifecycle` | `n:physics` | Own deterministic installation, startup, stepping, shutdown, reset, and snapshot orchestration contracts. | stable-candidate |
| `n:physics:body` | `n:physics` | Own portable provider-neutral body identity, state, mass properties, sleep state, lifecycle, and exact-once registry mutations. | stable-candidate |
| `n:physics:shape` | `n:physics` | Own portable provider-neutral collision-shape identity, geometry descriptors, validation, and exact-once registration. | stable-candidate |
| `n:physics:material` | `n:physics` | Own portable physical material identity, coefficients, surface classification, and deterministic pair-combine policy. | stable-candidate |
| `n:physics:collider` | `n:physics` | Own portable collider identity, attachment, filtering, sensor semantics, lifecycle, and exact-once records. | stable-candidate |
| `n:physics:detection` | `n:physics` | Own provider-neutral broad-phase and narrow-phase collision classification without contact or solver behavior. | stable-candidate |
| `n:physics:contact` | `n:physics` | Contact witnesses, manifold orientation and deterministic contact or sensor transitions. | stable-candidate |
| `n:physics:solver` | `n:physics` | Bounded time stepping and coupled linear and angular impulse resolution. | stable-candidate |
| `n:physics:queries` | `n:physics` | Deterministic spatial queries over collider poses. | stable-candidate |
| `n:physics:surfaces` | `n:physics` | Surface interaction and fluid response. | stable-candidate |
| `n:physics:constraints` | `n:physics` | Own portable constraint descriptors, exact records, lifecycle status, revisions, and break policy semantics. | stable-candidate |
| `n:physics:world` | `n:physics` | Own portable solver-facing Physics world records, physical fields, Physics time scales, and physical simulation regions. | stable-candidate |
| `n:policy` | - | Own product-neutral permission, guard, sandbox, and runtime safety decisions. | stable-candidate |
| `n:presentation` | - | Own renderer-neutral presentation descriptors and output policy contracts. | stable-candidate |
| `n:presentation:output` | `n:presentation` | Own surface, safe-area, viewport, aspect, bar, and render-resolution policy. | stable-candidate |
| `n:presentation:animation` | `n:presentation` | Own animation, pose, blend, rig, and timeline descriptors. | stable-candidate |
| `n:presentation:audio` | `n:presentation` | Own audio cue, music, ambience, mix, volume, and spatial audio descriptors. | stable-candidate |
| `n:presentation:ui` | `n:presentation` | Own renderer-neutral HUD, menu, prompt, notification, focus, selection, accessibility, and scale descriptors. | stable-candidate |
| `n:presentation:speech` | `n:presentation` | Own provider-neutral speech requests, voices, utterance lifecycle, and synthesis result contracts. | stable-candidate |
| `n:presentation:capture` | `n:presentation` | Own observation requests, view sets, framing, capture jobs, progress, and result contracts. | stable-candidate |
| `n:presentation:sky` | `n:presentation` | Own generic sky, atmosphere, cloud, horizon, and celestial descriptors. | stable-candidate |
| `n:render` | - | Own the canonical backend-neutral render-execution boundary and compose its atomic capability subdomains. | stable-candidate |
| `n:render:contracts` | `n:render` | Own portable Render provider, resource, frame, resolved-pass, shader-interface, and event boundary schemas. | stable-candidate |
| `n:render:lifecycle` | `n:render` | Own provider-neutral Render composition installation, startup, shutdown, reset, snapshot, and recovery state. | stable-candidate |
| `n:render:device` | `n:render` | Own portable Render device contracts, capability negotiation, semantic accounting, lifecycle, loss, and diagnostics. | stable-candidate |
| `n:render:surface` | `n:render` | Own portable output-surface descriptors, logical regions, format choices, and deterministic transition intents. | stable-candidate |
| `n:render:resource` | `n:render` | Own portable Render execution-resource identity, references, semantic residency, accounting, operation receipts, and lifecycle state. | stable-candidate |
| `n:render:buffer` | `n:render` | Own portable logical Buffer descriptors, explicit layouts, semantic typed views, and bounded provider update receipts. | stable-candidate |
| `n:render:texture` | `n:render` | Own portable logical Texture descriptors, typed views, formats, mip plans, streaming records, and proven subresource residency. | stable-candidate |
| `n:render:shader` | `n:render` | Own provider-neutral Shader source lineage, module and program composition, variants, compile state, reflection observations, and semantic cache links. | stable-candidate |
| `n:render:geometry` | `n:render` | Indexed triangle data, layout validation and deformation inputs. | stable-candidate |
| `n:render:lighting` | `n:render` | Evaluate material lighting, light sets and shadow visibility. | stable-candidate |
| `n:render:frame` | `n:render` | Sequence frame submission and device recovery. | stable-candidate |
| `n:render:scene` | `n:render` | Order scene instances and build draw batches. | stable-candidate |
| `n:render:animation` | `n:render` | Skin and deform indexed geometry. | stable-candidate |
| `n:render:effects` | `n:render` | Prepare effect samples and graph passes. | stable-candidate |
| `n:render:bridge` | `n:render` | Own published world and view projections. | stable-candidate |
| `n:render:capture` | `n:render` | Own portable RGBA frame extraction. | stable-candidate |
| `n:render:diagnostics` | `n:render` | Own observed rendering metrics. | stable-candidate |
| `n:render:postprocess` | `n:render` | Own portable image processing. | stable-candidate |
| `n:render:provider` | `n:render` | Own render backend admission and selection. | stable-candidate |
| `n:render:xr` | `n:render` | Own portable XR frame and swapchain contracts. | stable-candidate |
| `n:render:visibility` | `n:render` | Determine multi-view visibility and detail. | stable-candidate |
| `n:render:pipeline` | `n:render` | Validate rendering state and order attachment execution. | stable-candidate |
| `n:render:batch` | `n:render` | Own portable rendering batch state and validation. | stable-candidate |
| `n:render:execution` | `n:render` | Own realization-family semantics for portable Render work. | stable-candidate |
| `n:render:execution:gpu` | `n:render:execution` | Own semantics common to GPU-class rendering over Host GPU resources. | stable-candidate |
| `n:runtime` | - | Own deterministic engine lifecycle, ticks, state mutation contracts, and runtime service installation. | stable-candidate |
| `n:runtime:realtime` | `n:runtime` | Own event delivery, targeted subscriptions, resource and query surfaces, and deterministic tick ordering. | stable-candidate |
| `n:runtime:data` | `n:runtime` | Own schemas, snapshots, selectors, migrations, deterministic random streams, and portable data envelopes. | stable-candidate |
| `n:runtime:transaction` | `n:runtime` | Own portable repeat-safe operation and transaction receipts. | stable-candidate |
| `n:runtime:persistence` | `n:runtime` | Own save/load targets, save slots, recovery records, and adapter contracts. | stable-candidate |
| `n:runtime:sequence` | `n:runtime` | Coordinate optional typed operations, nested flow and reproducible execution. | stable-candidate |
| `n:runtime:startup` | `n:runtime` | Own launch truth, preparation facts, continuation choice, structured failure, and readiness receipts. | stable-candidate |
| `n:runtime:schedule` | `n:runtime` | Own deterministic elapsed-time schedules and occurrence records. | stable-candidate |
| `n:runtime:data:observation` | `n:runtime:data` | Own bounded portable committed observation history and provenance. | stable-candidate |
| `n:simulation` | - | Own deterministic simulation objectives, resources, hazards, pressure, checkpoints, timers, and resolution contracts. | stable-candidate |
| `n:simulation:physics` | `n:simulation` | Adapt legacy simulation descriptors and queries to validated Physics providers. | stable-candidate |
| `n:simulation:physics:articulated` | `n:simulation:physics` | Own articulated body topology, joint dynamics inputs, and backend-neutral articulation state. | stable-candidate |
| `n:simulation:motion` | `n:simulation` | Own intent-to-motion descriptors, movement modes, trajectories, velocity state, movement policies, and deterministic pose solving. | stable-candidate |
| `n:simulation:motion:articulated` | `n:simulation:motion` | Own target poses, joint limits, articulation motion plans, and drive requests. | stable-candidate |
| `n:simulation:particles` | `n:simulation` | Own portable particle state, emission, fixed ticks and nested activation. | stable-candidate |
| `n:simulation:motion:locomotion` | `n:simulation:motion` | Own deterministic action-to-motion intent and locomotion frame calculation. | stable-candidate |
| `n:simulation:motion:vehicle` | `n:simulation:motion` | Own deterministic vehicle movement, boost, bounds, and impact frames. | stable-candidate |
| `n:simulation:physics:world-contact` | `n:simulation:physics` | Own portable world-contact resolution and correction records. | stable-candidate |
| `n:simulation:recovery` | `n:simulation` | Own portable subject recovery records and deterministic recovery state. | stable-candidate |
| `n:simulation:recovery:soft-respawn` | `n:simulation:recovery` | Own exact-once portable subject recovery records. | stable-candidate |
| `n:simulation:economy` | `n:simulation` | Own portable economic account and cargo state primitives. | stable-candidate |
| `n:simulation:economy:accounts` | `n:simulation:economy` | Own finite account balances and economy transaction records. | stable-candidate |
| `n:simulation:economy:cargo` | `n:simulation:economy` | Own portable cargo inventory, carrying, condition, deposits, and quota state. | stable-candidate |
| `n:simulation:operations` | `n:simulation` | Own portable facility, occupant, and transport operation primitives. | stable-candidate |
| `n:simulation:operations:facility` | `n:simulation:operations` | Own deterministic facility capacity, condition, status, cycles, and operation receipts. | stable-candidate |
| `n:simulation:operations:occupant-flow` | `n:simulation:operations` | Own deterministic occupant spawning, patience, service, and abandonment state. | stable-candidate |
| `n:simulation:operations:transport-route` | `n:simulation:operations` | Own deterministic transport stops, carriers, capacity, travel, and arrival receipts. | stable-candidate |
| `n:simulation:hazard-field` | `n:simulation` | Own deterministic bounded hazard state, spawning, motion, and collision queries. | stable-candidate |
| `n:simulation:pursuit-pressure` | `n:simulation` | Own coherent pursuit distance, warning bands, caught state, recovery, and transition history. | stable-candidate |
| `n:simulation:progression` | `n:simulation` | Own portable progression capability and lifecycle ownership boundaries. | stable-candidate |
| `n:simulation:progression:lifecycle` | `n:simulation:progression` | Own prerequisite-gated lifecycle timing, completion, and portable effect descriptors. | stable-candidate |
| `n:spatial` | - | Own renderer-neutral transforms, coordinate spaces, bounds, zones, distance queries, and deterministic spatial math. | stable-candidate |
| `n:spatial:scale` | `n:spatial` | Own subject scale, scale anchors, proximity bands, and deterministic scale queries. | stable-candidate |
| `n:spatial:noise` | `n:spatial` | Seeded lattice, simplex and cellular noise. | stable-candidate |
| `n:spatial:fractal` | `n:spatial` | Weighted multiscale scalar compositions. | stable-candidate |
| `n:spatial:distance` | `n:spatial` | Classified distance primitives and constructive operations. | stable-candidate |
| `n:spatial:distortion` | `n:spatial` | Coordinate mappings and domain deformation. | stable-candidate |
| `n:spatial:field` | `n:spatial` | Scalar and vector fields and differential operators. | stable-candidate |
| `n:spatial:sampling` | `n:spatial` | Bounded point, grid, volume and stream sampling. | stable-candidate |
| `n:spatial:layout` | `n:spatial` | Own optional layout descriptions and deterministic placement of existing items in screen or world coordinate spaces. | stable-candidate |
| `n:world` | - | Own world identity, cells, partitions, surfaces, deterministic assembly, and world state receipts. | stable-candidate |
| `n:world:scene` | `n:world` | Own host-neutral scene identity, lifecycle, transition, binding descriptors, and scene snapshots. | stable-candidate |
| `n:world:weather` | `n:world` | Own weather conditions, tendencies, regions, layers, sampling, and deterministic evolution. | stable-candidate |
| `n:world:foundation` | `n:world` | Own deterministic foundation contributions, composition, sampling, and cell resolution. | stable-candidate |
| `n:world:feature` | `n:world` | Own semantic world feature definitions, registries, lifecycle, queries, and composition. | stable-candidate |
| `n:world:feature:landform` | `n:world:feature` | Own semantic elevation and landform feature descriptors. | stable-candidate |
| `n:world:feature:hydrology` | `n:world:feature` | Own semantic watershed, water path, water body, and wetland feature descriptors. | stable-candidate |
| `n:world:feature:ecology` | `n:world:feature` | Own semantic biome, habitat, vegetation-region, and ecotone feature descriptors. | stable-candidate |
| `n:world:feature:settlement` | `n:world:feature` | Own semantic settlement, route, structure, and infrastructure feature descriptors. | stable-candidate |
| `n:world:feature:atmosphere` | `n:world:feature` | Own semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors. | stable-candidate |
| `n:world:navigation` | `n:world` | Own renderer-neutral navigation graphs, path queries, route fields, and landmark guidance. | stable-candidate |
| `n:world:navigation:navmesh` | `n:world:navigation` | Own deterministic 2D navigation cells, portals, and 3D waypoint graphs derived from walkability. | stable-candidate |
| `n:world:navigation:pathfinding` | `n:world:navigation` | Own deterministic path requests, A* resolution, results, and graph adapters. | stable-candidate |
| `n:world:navigation:route-field` | `n:world:navigation` | Own generic route marker and corridor descriptors plus deterministic proximity queries. | stable-candidate |
| `n:world:navigation:landmark-guidance` | `n:world:navigation` | Own reusable landmark discovery, reach, completion, priority, and proximity state. | stable-candidate |
| `n:world:generation` | `n:world` | Own seeded regions, terrain-aware placement sites, corridors, connected graphs, and walkability generation. | stable-candidate |
| `n:world:terrain` | `n:world` | Own deterministic terrain layer evaluation, sampling, cell preparation, streaming state, and portable cell evidence. | stable-candidate |
| `n:world:water-surface` | `n:world` | Own renderer-neutral water zones, currents, drag, depth, wave phase, hazards, and spatial queries. | stable-candidate |
| `n:xr` | - | Own portable XR session transitions and frame timing. Normalize tracked player state and device samples for optional immersive and flat applications. | stable-candidate |
| `n:xr:rig` | `n:xr` | Track poses and movement, and deliver normalized input to Interaction. | stable-candidate |
| `n:xr:hand-input-adapter` | `n:xr` | Normalize desktop, gamepad, touch and simulated input. | stable-candidate |
| `n:xr:webxr-hand-adapter-dsk` | `n:xr` | Sample WebXR controllers, joints and haptic requests. | stable-candidate |
| `n:xr:openxr-hand-adapter-dsk` | `n:xr` | Normalize located OpenXR poses from a native host. | stable-candidate |

## Atomic Kits

| Kit | Domain | Public subpath | Responsibility |
| --- | --- | --- | --- |
| `actor-registry-kit` | `n:actor` | `nexusengine/domains/actor/registry` | Own neutral actor identities and embodiment references. |
| `creature-registry-kit` | `n:actor:creature` | `nexusengine/domains/actor/creature` | Register and resolve neutral creature embodiment definitions. |
| `character-registry-kit` | `n:actor:character` | `nexusengine/domains/actor/character` | Register and resolve active embodied character descriptors. |
| `player-authority-kit` | `n:actor:player` | `nexusengine/domains/actor/player` | Track player identity, possession, control authority, and spawn generations. |
| `agent-worker-kit` | `n:agent:worker` | `nexusengine/domains/agent/worker` | Maintain portable worker assignments and revision-checked result references. |
| `agent-graph-kit` | `n:agent:graph` | `nexusengine/domains/agent/graph` | Maintain bounded typed graphs with atomic patches, traversal and replay. |
| `agent-goal-kit` | `n:agent:goal` | `nexusengine/domains/agent/goal` | Interpret Agent graphs as evidence-bound conditional goals. |
| `agent-goal-loop-kit` | `n:agent:loop` | `nexusengine/domains/agent/loop/goal-graph` | Optionally follow goal graphs through existing model-neutral loop ports. |
| `agent-decision-kit` | `n:agent:decision` | `nexusengine/domains/agent/decision` | Validate and retain versioned typed judgments bound to Agent proposals and evidence. |
| `agent-cycle-kit` | `n:agent` | `nexusengine/domains/agent/cycle` | Record observations, action proposals, decision cycles, and execution receipts. |
| `asset-registry-kit` | `n:asset` | `nexusengine/domains/asset/registry` | Resolve asset manifests and bundles through content-addressed provider jobs. |
| `code-document-kit` | `n:authoring:code` | `nexusengine/domains/authoring/code/code-document` | Own revisioned source-code document operations. |
| `code-intelligence-kit` | `n:authoring:code:intelligence` | `nexusengine/domains/authoring/code/code-intelligence` | Own revision-bound language intelligence requests and proposed edits. |
| `authoring-design-kit` | `n:authoring:design` | `nexusengine/domains/authoring/design` | Define layout, intent and reusable scene structures. |
| `authoring-art-kit` | `n:authoring:art` | `nexusengine/domains/authoring/art` | Select modeling approaches and review editable visual assets. |
| `authoring-interaction-kit` | `n:authoring:interaction` | `nexusengine/domains/authoring/interaction` | Define interaction behavior and scenario acceptance. |
| `authoring-craft-kit` | `n:authoring:craft` | `nexusengine/domains/authoring/craft` | Coordinate discipline quality and targeted revision directions. |
| `authoring-agent-kit` | `n:authoring:agent` | `nexusengine/domains/authoring/agent` | Provide evidence-driven methods and review contracts to Authoring Workers. |
| `authoring-create-service-kit` | `n:authoring:create` | `nexusengine/domains/authoring/create/create-service` | Route creation requests to existing typed Project operations without owning duplicate content. |
| `authoring-import-registry-kit` | `n:authoring:importing` | `nexusengine/domains/authoring/importing/import-registry` | Own trusted canonical importer discovery and provider selection. |
| `authoring-import-validation-kit` | `n:authoring:importing` | `nexusengine/domains/authoring/importing/import-validation` | Validate a complete staged canonical import against the existing Project writer. |
| `authoring-import-commit-kit` | `n:authoring:importing` | `nexusengine/domains/authoring/importing/import-commit` | Commit validated imported documents atomically through Project with source guards. |
| `authoring-import-service-kit` | `n:authoring:importing` | `nexusengine/domains/authoring/importing/import-service` | Decode external bytes into editable documents and orchestrate staged import. |
| `authoring-project-package-kit` | `n:authoring:persistence` | `nexusengine/domains/authoring/persistence/project-package` | Encode and verify content-addressed Project snapshots, historical documents and image tiles. |
| `authoring-storage-provider-registry-kit` | `n:authoring:persistence` | `nexusengine/domains/authoring/persistence/storage-provider-registry` | Own canonical memory, filesystem and IndexedDB storage provider registration. |
| `authoring-save-kit` | `n:authoring:persistence` | `nexusengine/domains/authoring/persistence/save` | Persist a captured Project package with generation conflict protection. |
| `authoring-load-kit` | `n:authoring:persistence` | `nexusengine/domains/authoring/persistence/load` | Verify a stored package before atomically restoring the sole Project source authority. |
| `authoring-persistence-service-kit` | `n:authoring:persistence` | `nexusengine/domains/authoring/persistence/persistence-service` | Expose provider-neutral save and load without an Editor dependency. |
| `authoring-export-registry-kit` | `n:authoring:publishing:export` | `nexusengine/domains/authoring/publishing/export/export-registry` | Own canonical GLB, FBX and USDZ exporter selection and availability. |
| `authoring-export-capability-kit` | `n:authoring:publishing:export` | `nexusengine/domains/authoring/publishing/export/export-capability` | Inspect the exact delivery packet against a declared format profile. |
| `authoring-export-validation-kit` | `n:authoring:publishing:export` | `nexusengine/domains/authoring/publishing/export/export-validation` | Parse encoded artifacts and report native validation separately from external proof. |
| `authoring-export-receipt-kit` | `n:authoring:publishing:export` | `nexusengine/domains/authoring/publishing/export/export-receipt` | Own bounded idempotent export operation receipts; never serialize executable providers. |
| `authoring-export-service-kit` | `n:authoring:publishing:export` | `nexusengine/domains/authoring/publishing/export/export-service` | Orchestrate encode, native validation, source-guarded publication and export receipts. |
| `authoring-document-validation-kit` | `n:authoring:validation` | `nexusengine/domains/authoring/validation/document-validation` | Validate an existing document through canonical Project schemas and reference invariants. |
| `authoring-project-validation-kit` | `n:authoring:validation` | `nexusengine/domains/authoring/validation/project-validation` | Expose read-only validation of the complete current Project. |
| `authoring-delivery-validation-kit` | `n:authoring:validation` | `nexusengine/domains/authoring/validation/delivery-validation` | Expose read-only publishing preparation diagnostics. |
| `authoring-format-validation-kit` | `n:authoring:validation` | `nexusengine/domains/authoring/validation/format-validation` | Expose export compatibility and artifact validation through canonical providers. |
| `authoring-validation-report-kit` | `n:authoring:validation` | `nexusengine/domains/authoring/validation/validation-report` | Provide the public Authoring validation facade and normalized reports. |
| `authoring-modifier-service-kit` | `n:authoring:modifier` | `nexusengine/domains/authoring/modifier` | Own modifier source operations. |
| `authoring-publishing-service-kit` | `n:authoring:publishing` | `nexusengine/domains/authoring/publishing` | Own publishing source operations. |
| `authoring-sequence-service-kit` | `n:authoring:sequence` | `nexusengine/domains/authoring/sequence` | Own sequence source operations. |
| `authoring-domain-composition-service-kit` | `n:authoring:domain-composition` | `nexusengine/domains/authoring/domain-composition` | Own domain-composition source operations. |
| `authoring-assembly-service-kit` | `n:authoring:assembly` | `nexusengine/domains/authoring/assembly` | Own assembly source operations, modular placement and footprint clearance. |
| `authoring-animation-service-kit` | `n:authoring:animation` | `nexusengine/domains/authoring/animation` | Own animation source operations. |
| `authoring-skin-service-kit` | `n:authoring:skin` | `nexusengine/domains/authoring/skin` | Own skin source operations. |
| `authoring-rig-service-kit` | `n:authoring:rig` | `nexusengine/domains/authoring/rig` | Own rig source operations. |
| `authoring-paint-service-kit` | `n:authoring:paint` | `nexusengine/domains/authoring/paint` | Own paint source operations. |
| `authoring-material-service-kit` | `n:authoring:material` | `nexusengine/domains/authoring/material` | Own material source operations. |
| `authoring-uv-service-kit` | `n:authoring:uv` | `nexusengine/domains/authoring/uv` | Own uv source operations. |
| `authoring-curve-service-kit` | `n:authoring:curve` | `nexusengine/domains/authoring/curve` | Own curve source operations. |
| `authoring-sculpt-service-kit` | `n:authoring:sculpt` | `nexusengine/domains/authoring/sculpt` | Own sculpt source operations. |
| `authoring-brush-service-kit` | `n:authoring:brush` | `nexusengine/domains/authoring/brush` | Own brush source operations. |
| `authoring-workspace-service-kit` | `n:authoring:workspace` | `nexusengine/domains/authoring/workspace` | Own workspace source operations. |
| `authoring-domain-contract-kit` | `n:authoring` | `nexusengine/domains/authoring/contract` | Own contract Authoring contracts and operations. |
| `authoring-project-document-kit` | `n:authoring:project` | `nexusengine/domains/authoring/project` | Own project Authoring contracts and operations. |
| `authoring-mesh-document-kit` | `n:authoring:mesh` | `nexusengine/domains/authoring/mesh` | Own mesh Authoring contracts and operations. |
| `authoring-editing-session-kit` | `n:authoring:editing` | `nexusengine/domains/authoring/editing` | Own editing Authoring contracts and operations. |
| `toolchain-registry-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/toolchain-registry` | Register compiler, interpreter and runtime tool descriptors. |
| `toolchain-resolution-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/toolchain-resolution` | Resolve compatible tools and complete runtime dependencies. |
| `compiler-driver-kit` | `n:build:compile` | `nexusengine/domains/build/compile/compiler-driver` | Execute reviewed compiler drivers against isolated source snapshots. |
| `host-native-target-kit` | `n:build:target:host-native` | `nexusengine/domains/build/target/host-native/host-native-target` | Compile Rust and embedded Node contract bindings for local host proof; no redistributable package claim. |
| `project-source-kit` | `n:build:source` | `nexusengine/domains/build/source/project-source` | Read a deterministic project inventory without following links or mutating source. |
| `source-fingerprint-kit` | `n:build:source` | `nexusengine/domains/build/source/source-fingerprint` | Create the canonical SHA-256 project fingerprint. |
| `dependency-source-kit` | `n:build:source` | `nexusengine/domains/build/source/dependency-source` | Resolve exact dependency source identities and recursive lockfile closure. |
| `source-cache-kit` | `n:build:source` | `nexusengine/domains/build/source/source-cache` | Store and verify immutable source bytes by SHA-256. |
| `module-graph-kit` | `n:build:source` | `nexusengine/domains/build/source/module-graph` | Build a deterministic AST-derived module graph. |
| `javascript-ast-kit` | `n:build:analysis` | `nexusengine/domains/build/analysis/javascript-ast` | Parse JavaScript and TypeScript with a real compiler AST. |
| `type-analysis-kit` | `n:build:analysis` | `nexusengine/domains/build/analysis/type-analysis` | Run typed compiler diagnostics without emitting or mutating source. |
| `effect-analysis-kit` | `n:build:analysis` | `nexusengine/domains/build/analysis/effect-analysis` | Classify ambient capabilities and unsupported dynamic effects from AST nodes. |
| `dependency-analysis-kit` | `n:build:analysis` | `nexusengine/domains/build/analysis/dependency-analysis` | Prove relative and external dependency closure. |
| `kit-ir-kit` | `n:build:ir` | `nexusengine/domains/build/ir/kit-ir` | Create serializable high-level Kit IR with source lineage. |
| `execution-ir-kit` | `n:build:ir` | `nexusengine/domains/build/ir/execution-ir` | Create deterministic dependency-ordered Execution IR. |
| `ir-validation-kit` | `n:build:ir` | `nexusengine/domains/build/ir/ir-validation` | Reject invalid, cyclic, unsupported, or incomplete IR. |
| `source-map-kit` | `n:build:ir` | `nexusengine/domains/build/ir/source-map` | Map generated execution operations to source AST identities. |
| `portability-classifier-kit` | `n:build:classification` | `nexusengine/domains/build/classification/portability-classifier` | Classify each whole module and composition as native, native-adapter, JavaScript, or unsupported. |
| `capability-resolution-kit` | `n:build:classification` | `nexusengine/domains/build/classification/capability-resolution` | Resolve target capabilities and exact reviewed substitutions. |
| `fallback-selection-kit` | `n:build:classification` | `nexusengine/domains/build/classification/fallback-selection` | Select fail-closed whole-Kit fallback per target and profile. |
| `build-request-kit` | `n:build:orchestration` | `nexusengine/domains/build/orchestration/build-request` | Normalize one project, profile, options, and target set. |
| `target-set-kit` | `n:build:orchestration` | `nexusengine/domains/build/orchestration/target-set` | Normalize repeated target flags into one sorted unique set. |
| `build-plan-kit` | `n:build:orchestration` | `nexusengine/domains/build/orchestration/build-plan` | Create the immutable deterministic multi-target plan hash. |
| `build-approval-kit` | `n:build:orchestration` | `nexusengine/domains/build/orchestration/build-approval` | Require approval for the exact unchanged plan hash. |
| `build-execution-kit` | `n:build:orchestration` | `nexusengine/domains/build/orchestration/build-execution` | Execute shared stages once and isolated target stages with project immutability proof. |
| `build-receipt-kit` | `n:build:orchestration` | `nexusengine/domains/build/orchestration/build-receipt` | Persist aggregate and per-target exactly-once Build receipts. |
| `rust-lowering-kit` | `n:build:compile` | `nexusengine/domains/build/compile/rust-lowering` | Lower supported Execution IR into deterministic Rust source. |
| `javascript-fallback-kit` | `n:build:compile` | `nexusengine/domains/build/compile/javascript-fallback` | Execute capability-restricted whole-Kit QuickJS-NG fallback. |
| `runtime-abi-kit` | `n:build:compile` | `nexusengine/domains/build/compile/runtime-abi` | Define the stable native runtime handle and batch-operation ABI. |
| `native-runtime-link-kit` | `n:build:compile` | `nexusengine/domains/build/compile/native-runtime-link` | Create exact generated-runtime and native-library link plans. |
| `toolchain-source-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/toolchain-source` | Own immutable official toolchain and native dependency source records. |
| `toolchain-discovery-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/toolchain-discovery` | Discover installed toolchains without shell evaluation. |
| `toolchain-provision-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/toolchain-provision` | Provision approved exact official sources on demand after integrity and license checks. |
| `isolated-stage-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/isolated-stage` | Create content-addressed build stages outside projects. |
| `process-execution-kit` | `n:build:toolchain` | `nexusengine/domains/build/toolchain/process-execution` | Run argument-array commands inside an allowed Build stage. |
| `target-registry-kit` | `n:build:target` | `nexusengine/domains/build/target/target-registry` | Register explicit target providers and reject collisions. |
| `web-live-target-kit` | `n:build:target:web-live` | `nexusengine/domains/build/target/web-live/web-live-target` | Emit verified live ESM source, loader, service worker, and cache policy. |
| `web-static-target-kit` | `n:build:target:web-static` | `nexusengine/domains/build/target/web-static/web-static-target` | Emit a self-contained static Web directory. |
| `openxr-runtime-kit` | `n:build:target:openxr` | `nexusengine/domains/build/target/openxr/openxr-runtime` | Own OpenXR loader, session, spaces, frame timing, and lifecycle contracts. |
| `openxr-input-kit` | `n:build:target:openxr` | `nexusengine/domains/build/target/openxr/openxr-input` | Own OpenXR action sets, bindings, haptics, and input snapshots. |
| `openxr-render-kit` | `n:build:target:openxr` | `nexusengine/domains/build/target/openxr/openxr-render` | Own OpenXR views, swapchains, blend modes, and per-eye submission descriptors. |
| `android-target-kit` | `n:build:target:android` | `nexusengine/domains/build/target/android/android-target` | Coordinate Android player selection, native linking and verified APK packaging. |
| `android-xr-target-kit` | `n:build:target:android-xr` | `nexusengine/domains/build/target/android-xr/android-xr-target` | Own Android ARM64 lifecycle, SDK/NDK, Gradle, APK, and OpenXR binding stages. |
| `pcvr-target-kit` | `n:build:target:pcvr` | `nexusengine/domains/build/target/pcvr/pcvr-target` | Own Windows x64 host, OpenXR loader, executable package, and runtime validation stages. |
| `artifact-cache-kit` | `n:build:artifact` | `nexusengine/domains/build/artifact/artifact-cache` | Reuse successful immutable target artifacts by plan identity. |
| `artifact-manifest-kit` | `n:build:artifact` | `nexusengine/domains/build/artifact/artifact-manifest` | Create canonical per-target artifact manifests. |
| `artifact-integrity-kit` | `n:build:artifact` | `nexusengine/domains/build/artifact/artifact-integrity` | Verify every artifact file against SHA-256. |
| `artifact-output-kit` | `n:build:artifact` | `nexusengine/domains/build/artifact/artifact-output` | Publish immutable artifacts only outside source projects. |
| `project-immutability-kit` | `n:build:proof` | `nexusengine/domains/build/proof/project-immutability` | Compare before and after project fingerprints byte-for-byte. |
| `cross-runtime-parity-kit` | `n:build:proof` | `nexusengine/domains/build/proof/cross-runtime-parity` | Compare canonical replay outputs across target runtimes. |
| `target-validation-kit` | `n:build:proof` | `nexusengine/domains/build/proof/target-validation` | Require target-specific executable artifact validation. |
| `web-module-linker-kit` | `n:build:compile` | `nexusengine/domains/build/compile/web-module-linker` | Materialize a verified, content-addressed browser module closure from immutable project sources. |
| `camel-runtime-kit` | `n:camel` | `nexusengine/domains/camel/runtime` | Execute a pinned bundled Camel interpreter against shared Nexus instances. |
| `camera-descriptor-kit` | `n:camera` | `nexusengine/domains/camera/control` | Manage camera targets, modes, smoothing, and renderer-neutral camera policy. |
| `camera-framing-kit` | `n:camera` | `nexusengine/domains/camera/framing` | Calculate perspective and orthographic subject framing for a viewport. |
| `camera-control-math-kit` | `n:camera` | `nexusengine/domains/camera/control-math` | Calculate camera-relative yaw, orbit limits, and root handoff state. |
| `third-person-camera-kit` | `n:camera:third-person` | `nexusengine/domains/camera/third-person` | Produce deterministic renderer-neutral third-person camera descriptors from public Character and Motion bindings. |
| `camera-world-occlusion-adapter-kit` | `n:camera:third-person` | `nexusengine/domains/camera/adapters/camera-world-occlusion` | Constrain Third-Person Camera descriptors with public terrain and physics query results without owning camera or world state. |
| `camera-binding-kit` | `n:camera` | `nexusengine/domains/camera/execution/camera-binding` | Own portable camera binding semantics and deterministic state. |
| `camera-jitter-kit` | `n:camera` | `nexusengine/domains/camera/execution/camera-jitter` | Own portable camera jitter semantics and deterministic state. |
| `camera-projection-kit` | `n:camera` | `nexusengine/domains/camera/execution/camera-projection` | Own portable camera projection semantics and deterministic state. |
| `camera-reprojection-kit` | `n:camera` | `nexusengine/domains/camera/execution/camera-reprojection` | Own portable camera reprojection semantics and deterministic state. |
| `camera-view-kit` | `n:camera` | `nexusengine/domains/camera/execution/camera-view` | Own portable camera view semantics and deterministic state. |
| `camera-viewport-kit` | `n:camera` | `nexusengine/domains/camera/execution/camera-viewport` | Own portable camera viewport semantics and deterministic state. |
| `multiview-camera-kit` | `n:camera` | `nexusengine/domains/camera/execution/multiview-camera` | Own portable multiview camera semantics and deterministic state. |
| `stereo-camera-kit` | `n:camera` | `nexusengine/domains/camera/execution/stereo-camera` | Own portable stereo camera semantics and deterministic state. |
| `composition-registry-kit` | `n:composition` | `nexusengine/domains/composition/registry` | Maintain normalized composition metadata and produce deterministic plans and receipts. |
| `compute-graph-kit` | `n:compute` | `nexusengine/domains/compute/graph` | Validate compute descriptors, create deterministic dependency-ordered dispatch plans, and execute them through an injected provider or Compute Host. |
| `model-registry-kit` | `n:compute:model` | `nexusengine/domains/compute/model` | Register model descriptors and capabilities without executing inference. |
| `diagnostics-kit` | `n:diagnostics` | `nexusengine/domains/diagnostics/runtime` | Collect serializable telemetry, runtime health, determinism, and performance evidence. |
| `debug-descriptor-kit` | `n:diagnostics` | `nexusengine/domains/diagnostics/debug` | Record renderer-neutral rays, markers, scalars, and capture packets for diagnostics. |
| `debug-draw-descriptor-kit` | `n:diagnostics` | `nexusengine/domains/diagnostics/debug-draw` | Create stateless renderer-neutral debug draw descriptors. |
| `decision-routing-kit` | `n:harness:routing` | `nexusengine/domains/harness/routing` | Validate and resolve capability route requests. |
| `host-capability-kit` | `n:host` | `nexusengine/domains/host/capabilities` | Describe available host capabilities and select declarative fallback modes. |
| `inference-contract-kit` | `n:inference` | `nexusengine/domains/inference/contract` | Validate neutral inference request and result envelopes. |
| `inference-provider-pool-kit` | `n:inference:provider` | `nexusengine/domains/inference/provider` | Register inference endpoints and reserve bounded instance capacity. |
| `interaction-kit` | `n:interaction` | `nexusengine/domains/interaction/runtime` | Manage interaction targets, affordances, activation, and results. |
| `input-contract-kit` | `n:interaction:input` | `nexusengine/domains/interaction/input` | Register action sets and normalize semantic input actions, axes, contexts, and bindings. |
| `assistance-target-kit` | `n:interaction:assistance-target` | `nexusengine/domains/interaction/assistance-target` | Own assistance target urgency, attachment, terminal completion, loss, and deterministic selection. |
| `environmental-affordance-kit` | `n:interaction:environmental-affordance` | `nexusengine/domains/interaction/environmental-affordance` | Own read-only affordance proximity queries and exact-once activation progress. |
| `request-queue-kit` | `n:interaction:request:queue` | `nexusengine/domains/interaction/request/queue` | Own deterministic queued requests, patience, fulfillment, expiry, and portable effect descriptors. |
| `request-fulfillment-kit` | `n:interaction:request:fulfillment` | `nexusengine/domains/interaction/request/fulfillment` | Own spatial request destinations, deadlines, completion, expiry, and reward totals. |
| `transfer-zone-kit` | `n:interaction:transfer-zone` | `nexusengine/domains/interaction/transfer-zone` | Own accepted types, dwell, capacity, occupancy, and exact-once transfer completions. |
| `occupant-request-adapter-kit` | `n:interaction:request:queue` | `nexusengine/domains/interaction/adapters/occupant-request` | Translate Occupant Flow need records into exact-once Request Queue entries. |
| `transport-request-adapter-kit` | `n:interaction:request:queue` | `nexusengine/domains/interaction/adapters/transport-request` | Translate Transport Route arrivals into exact-once Request Queue fulfillment commands. |
| `request-economy-adapter-kit` | `n:interaction:request:queue` | `nexusengine/domains/interaction/adapters/request-economy` | Translate fulfilled or expired Request Queue outcomes into exact-once Economy transactions. |
| `lighting-descriptor-kit` | `n:lighting` | `nexusengine/domains/lighting/descriptions` | Own portable lighting descriptions. |
| `reflection-descriptor-kit` | `n:lighting` | `nexusengine/domains/lighting/reflection` | Describe renderer-neutral reflection probes, plans, and update policy. |
| `material-contract-kit` | `n:material` | `nexusengine/domains/material/contract` | Define the canonical backend-neutral Render Material execution boundary. |
| `material-binding-kit` | `n:material` | `nexusengine/domains/material/binding` | Map portable Material slots to one exact Shader program interface. |
| `material-parameter-kit` | `n:material` | `nexusengine/domains/material/parameter` | Own typed portable values for exact Material parameter slots. |
| `texture-binding-kit` | `n:material` | `nexusengine/domains/material/texture-binding` | Bind exact resident Texture views and subresources to Material slots. |
| `sampler-binding-kit` | `n:material` | `nexusengine/domains/material/sampler-binding` | Own portable sampler state for exact Material sampler slots. |
| `material-instance-kit` | `n:material` | `nexusengine/domains/material/instance` | Compose one complete portable Material execution instance from exact bindings. |
| `material-variant-kit` | `n:material` | `nexusengine/domains/material/variant` | Resolve an exact Shader variant and complete Material binding override set. |
| `material-validation-kit` | `n:material` | `nexusengine/domains/material/validation` | Prove one Material target against exact completed Shader compile and reflection records. |
| `material-cache-kit` | `n:material` | `nexusengine/domains/material/cache` | Link current Material validation to an exact resident material Render Resource. |
| `material-descriptor-kit` | `n:material` | `nexusengine/domains/material/descriptions` | Own portable material descriptions. |
| `mcp-registry-kit` | `n:mcp` | `nexusengine/domains/mcp/registry` | Register and dispatch schema-valid MCP providers through an explicit authorization boundary. |
| `network-contract-kit` | `n:network` | `nexusengine/domains/network/contracts` | Describe portable network messages and synchronization without implementing transport. |
| `network-transport-contract-kit` | `n:network:transport` | `nexusengine/domains/network/transport` | Validate provider-neutral transport capabilities and portable channel messages. |
| `multiplayer-contract-kit` | `n:network:multiplayer` | `nexusengine/domains/network/multiplayer` | Own the protocol version and deterministic inbound queue contract. |
| `multiplayer-session-kit` | `n:network:multiplayer:session` | `nexusengine/domains/network/multiplayer/session` | Manage portable session phases, peer readiness, and disconnect state. |
| `multiplayer-authority-kit` | `n:network:multiplayer:authority` | `nexusengine/domains/network/multiplayer/authority` | Enforce one authoritative host and portable state ownership declarations. |
| `multiplayer-tick-sync-kit` | `n:network:multiplayer:tick-sync` | `nexusengine/domains/network/multiplayer/tick-sync` | Map explicit remote timing samples onto deterministic local ticks. |
| `multiplayer-replication-kit` | `n:network:multiplayer:replication` | `nexusengine/domains/network/multiplayer/replication` | Create sequence-numbered input and snapshot envelopes and reject stale packets. |
| `object-registry-kit` | `n:object` | `nexusengine/domains/object/registry` | Own object identity and renderer-neutral lifecycle records. |
| `object-shape-kit` | `n:object:shape` | `nexusengine/domains/object/shape` | Derive and qualify renderer-neutral geometric shape candidates. |
| `object-fidelity-kit` | `n:object:fidelity` | `nexusengine/domains/object/fidelity` | Package and select valid object fidelity forms. |
| `object-vegetation-kit` | `n:object:vegetation` | `nexusengine/domains/object/vegetation` | Own deterministic plant species, instances, and lifecycle state. |
| `object-tree-kit` | `n:object:vegetation:tree` | `nexusengine/domains/object/vegetation/tree` | Produce deterministic tree structure, canopy, growth, and fidelity descriptors. |
| `object-foliage-kit` | `n:object:vegetation:foliage` | `nexusengine/domains/object/vegetation/foliage` | Produce deterministic foliage structures and descriptors. |
| `object-vegetation-ecology-kit` | `n:object:vegetation:ecology` | `nexusengine/domains/object/vegetation/ecology` | Score vegetation suitability and select species deterministically. |
| `object-placement-kit` | `n:object:placement` | `nexusengine/domains/object/placement` | Create, validate, and replay deterministic object placement receipts. |
| `object-meshoptimizer-shape-provider-kit` | `n:object:shape` | `nexusengine/domains/object/shape/meshoptimizer-provider` | Resolve object shape jobs through an explicitly registered meshoptimizer-compatible provider. |
| `object-shape-fidelity-adapter-kit` | `n:object:fidelity` | `nexusengine/domains/object/adapters/shape-fidelity` | Translate qualified shape records into Object Fidelity form requests. |
| `object-vegetation-bridge-kit` | `n:object:vegetation` | `nexusengine/domains/object/adapters/vegetation-object` | Project vegetation identities into canonical Object descriptors without owning either state. |
| `physics-body-report-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-body-report` | Expose filtered, detached body counts, status, revisions and motion summaries. |
| `physics-contact-report-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-contact-report` | Summarize active manifolds, sensors and contact transitions per tick. |
| `physics-query-report-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-query-report` | Report filtered hits, misses, unsupported shapes and cost without changing queries. |
| `physics-capability-report-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-capability-report` | Describe available, selected and missing capabilities with their origins. |
| `physics-debug-descriptor-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-debug-descriptor` | Emit bounded portable debug primitives for poses, proxies and constraints. |
| `physics-error-report-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-error-report` | Expose bounded structured errors with provenance and recovery status. |
| `physics-performance-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-performance` | Measure complete host latency, worker queue time, transfer, allocation and phase costs. |
| `physics-step-report-kit` | `n:physics:diagnostics` | `nexusengine/domains/physics/diagnostics/physics-step-report` | Join tick identity, solver results, island costs, break counts and commit status. |
| `physics-provider-capability-kit` | `n:physics:provider` | `nexusengine/domains/physics/provider/physics-provider-capability` | Reuse runtime negotiation to distinguish native, projected and unsupported behavior. |
| `physics-provider-selection-kit` | `n:physics:provider` | `nexusengine/domains/physics/provider/physics-provider-selection` | Select deterministically by required features, version, environment and explicit preference. |
| `physics-provider-health-kit` | `n:physics:provider` | `nexusengine/domains/physics/provider/physics-provider-health` | Report startup, ready, degraded, reset and disposed status without mutating the solver. |
| `physics-provider-registry-kit` | `n:physics:provider` | `nexusengine/domains/physics/provider/physics-provider-registry` | Track immutable provider descriptors keyed by ID and version separately from live handles. |
| `physics-provider-fallback-kit` | `n:physics:provider` | `nexusengine/domains/physics/provider/physics-provider-fallback` | Apply explicit reject or projected policy only at a valid transaction boundary. |
| `articulation-tree-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/articulation-tree` | Build stable parent and child traversal per supported tree. |
| `articulation-registry-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/articulation-registry` | Bind articulation IDs and generations to the existing body and constraint registries. |
| `articulated-body-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/articulated-body` | Compile validated links into existing coupled islands. Resolve mass and inertia explicitly. |
| `inverse-dynamics-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/inverse-dynamics` | Compute required joint efforts by forward kinematics and reverse force accumulation on supported trees. |
| `joint-state-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/joint-state` | Derive local position, angular or linear rate and effort from committed joint frames. |
| `joint-limit-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/joint-limit` | Use existing limit descriptors and projection for per-joint bounds. |
| `joint-motor-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/joint-motor` | Map approved motor targets to one effort budget per joint and tick. |
| `articulated-drive-kit` | `n:physics:articulation` | `nexusengine/domains/physics/articulation/articulated-drive` | Translate Simulation pose targets through bounded joint drives with one integration authority. |
| `contact-recovery-kit` | `n:physics:recovery` | `nexusengine/domains/physics/recovery/contact-recovery` | Reconstruct or invalidate manifolds and proxies after restore, detach or relocation. |
| `invalid-state-detection-kit` | `n:physics:recovery` | `nexusengine/domains/physics/recovery/invalid-state-detection` | Validate finite state, pose, topology, receipt consistency and convergence before commit. |
| `kill-boundary-kit` | `n:physics:recovery` | `nexusengine/domains/physics/recovery/kill-boundary` | Report configured physical bounds crossings without choosing game rules. |
| `physics-failure-receipt-kit` | `n:physics:recovery` | `nexusengine/domains/physics/recovery/physics-failure-receipt` | Return a bounded structured failure with tick, cause, ownership and restoration status. |
| `soft-respawn-contract-kit` | `n:physics:recovery` | `nexusengine/domains/physics/recovery/soft-respawn-contract` | Offer a portable recovery request to the existing Simulation recovery service. |
| `deterministic-math-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/deterministic-math` | Fix accumulation order, operation order and finite-value policy for declared targets. |
| `deterministic-order-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/deterministic-order` | Define a total order over structured identities, avoiding locale-sensitive comparison. |
| `deterministic-seed-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/deterministic-seed` | Use explicit seeds and stable per-world, tick and entity streams where randomness is required. |
| `physics-state-hash-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/physics-state-hash` | Version a canonical encoding of authoritative state and logical events. |
| `physics-parity-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/physics-parity` | Compare serial and worker timelines using state digests and field-level differences. |
| `physics-checkpoint-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/physics-checkpoint` | Capture restorable state, participant revisions, cursors, provider identity and time. |
| `physics-rollback-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/physics-rollback` | Restore participants in dependency order and invalidate all abandoned job attempts. |
| `physics-replay-kit` | `n:physics:determinism` | `nexusengine/domains/physics/determinism/physics-replay` | Replay accepted inputs from the same checkpoint and content identities. |
| `physics-command-buffer-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-command-buffer` | Freeze commands by world, epoch, tick, emitter and sequence. |
| `physics-event-buffer-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-event-buffer` | Stage contact, sensor and joint transitions until the host confirms success. |
| `physics-island-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-island` | Share moving-body connectivity with the mixed solver and keep static anchors read-only. |
| `physics-job-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-job` | Describe immutable island inputs with epoch, tick, partition, topology and attempt. |
| `physics-scheduling-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-scheduling` | Plan ready work deterministically, cap queue depth and backpressure. |
| `physics-barrier-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-barrier` | Accept each current result once and commit only a complete matching set. |
| `physics-worker-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-worker` | Use the Compute worker transport for isolated solves and explicit teardown. |
| `physics-parallel-dispatch-kit` | `n:physics:execution` | `nexusengine/domains/physics/execution/physics-parallel-dispatch` | Send independent jobs to actual workers and preserve a serial reference route. |
| `spatial-transform-sync-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/spatial-transform-sync` | Separate scale and local rotation, compose local collider offsets and return one detached world pose per target. |
| `object-shape-sync-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/object-shape-sync` | Resolve explicit root and part references, verify the provider and content, derive local attachment plans and reuse equivalent shape IDs. |
| `actor-body-sync-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/actor-body-sync` | Map distinct actor, optional object and body IDs. Validate current records, status and generation on every use. |
| `motion-intent-sync-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/motion-intent-sync` | Validate explicit IDs, sequence and target binding. Translate object vectors to arrays and sort deterministically. |
| `world-surface-sync-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/world-surface-sync` | Use the explicit world link and frame, map normal and signed distance, select eligible support once. |
| `terrain-collider-sync-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/terrain-collider-sync` | Plan content-keyed static shapes, place their origins once, sample the prepared triangles, reconcile owned collider and proxy records. |
| `physics-output-state-kit` | `n:physics:integration` | `nexusengine/domains/physics/integration/physics-output-state` | Join solver, body receipt and lifecycle step, canonicalize ordering, reject mismatched revisions and keep output bounded. |
| `physics-domain-contract-kit` | `n:physics` | `nexusengine/domains/physics/contract` | Expose the canonical backend-neutral Physics ownership and contract boundary. |
| `physics-provider-contract-kit` | `n:physics:contracts` | `nexusengine/domains/physics/provider-contract` | Describe and validate backend Physics providers without owning a concrete solver. |
| `physics-state-schema-kit` | `n:physics:contracts` | `nexusengine/domains/physics/state-schema` | Validate and normalize portable Physics snapshots for deterministic replay. |
| `physics-command-schema-kit` | `n:physics:contracts` | `nexusengine/domains/physics/command-schema` | Define deterministic, exact-once Physics command envelopes. |
| `physics-event-schema-kit` | `n:physics:contracts` | `nexusengine/domains/physics/event-schema` | Define ordered, portable Physics event envelopes. |
| `physics-query-schema-kit` | `n:physics:contracts` | `nexusengine/domains/physics/query-schema` | Define read-only portable Physics query request and result envelopes. |
| `physics-installation-kit` | `n:physics:lifecycle` | `nexusengine/domains/physics/lifecycle/installation` | Own the aggregate phase and provider identity for one installed Physics composition. |
| `physics-startup-kit` | `n:physics:lifecycle` | `nexusengine/domains/physics/lifecycle/startup` | Own deterministic startup requests and provider-readiness receipts. |
| `physics-step-kit` | `n:physics:lifecycle` | `nexusengine/domains/physics/lifecycle/step` | Own deterministic Physics step requests, completion ordering, and provider-neutral frame receipts. |
| `physics-shutdown-kit` | `n:physics:lifecycle` | `nexusengine/domains/physics/lifecycle/shutdown` | Own deterministic provider shutdown requests and completion receipts. |
| `physics-reset-kit` | `n:physics:lifecycle` | `nexusengine/domains/physics/lifecycle/reset` | Reset composed Physics lifecycle state atomically through public capability APIs. |
| `physics-snapshot-kit` | `n:physics:lifecycle` | `nexusengine/domains/physics/lifecycle/snapshot` | Capture and atomically restore portable snapshots of composed Physics lifecycle state. |
| `body-identity-kit` | `n:physics:body` | `nexusengine/domains/physics/body/identity` | Normalize stable portable Physics body identity, tags, and metadata. |
| `body-type-kit` | `n:physics:body` | `nexusengine/domains/physics/body/type` | Normalize static, dynamic, and kinematic Physics body modes. |
| `body-pose-kit` | `n:physics:body` | `nexusengine/domains/physics/body/pose` | Normalize body position and canonical quaternion orientation. |
| `body-velocity-kit` | `n:physics:body` | `nexusengine/domains/physics/body/velocity` | Normalize finite linear and angular Physics body velocity descriptors. |
| `body-force-kit` | `n:physics:body` | `nexusengine/domains/physics/body/force` | Normalize portable force, torque, and impulse accumulator descriptors. |
| `body-mass-kit` | `n:physics:body` | `nexusengine/domains/physics/body/mass` | Normalize body mass, inverse mass, and center-of-mass descriptors. |
| `body-inertia-kit` | `n:physics:body` | `nexusengine/domains/physics/body/inertia` | Normalize principal inertia, inverse inertia, and local inertia orientation. |
| `body-damping-kit` | `n:physics:body` | `nexusengine/domains/physics/body/damping` | Normalize finite nonnegative linear and angular damping descriptors. |
| `body-sleep-kit` | `n:physics:body` | `nexusengine/domains/physics/body/sleep` | Normalize body sleep state and explicit exact-once sleep commands. |
| `body-wake-kit` | `n:physics:body` | `nexusengine/domains/physics/body/wake` | Normalize explicit exact-once Physics body wake commands. |
| `body-lifecycle-kit` | `n:physics:body` | `nexusengine/domains/physics/body/lifecycle` | Normalize active and disabled body lifecycle state and exact transition commands. |
| `body-state-kit` | `n:physics:body` | `nexusengine/domains/physics/body/state` | Compose atomic portable body descriptors into one coherent provider-neutral body state. |
| `body-registry-kit` | `n:physics:body` | `nexusengine/domains/physics/body/registry` | Own portable Physics body records and exact-once lifecycle transitions without solver execution. |
| `shape-identity-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/identity` | Normalize stable portable Physics shape identity, type, and metadata. |
| `shape-validation-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/validation` | Validate any canonical portable Physics shape descriptor without mutation. |
| `sphere-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/sphere` | Normalize portable sphere collision geometry. |
| `box-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/box` | Normalize portable box collision geometry. |
| `capsule-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/capsule` | Normalize portable capsule collision geometry. |
| `cylinder-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/cylinder` | Normalize portable cylinder collision geometry. |
| `cone-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/cone` | Normalize portable cone collision geometry. |
| `plane-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/plane` | Normalize portable infinite-plane collision geometry. |
| `convex-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/convex` | Normalize portable convex-hull collision geometry. |
| `triangle-mesh-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/triangle-mesh` | Normalize indexed portable triangle-mesh collision geometry. |
| `heightfield-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/heightfield` | Normalize sampled portable heightfield collision geometry. |
| `compound-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/compound` | Normalize portable compound collision-shape references and local poses. |
| `scaled-shape-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/scaled` | Normalize portable positive nonuniform scaling of a referenced collision shape. |
| `shape-registry-kit` | `n:physics:shape` | `nexusengine/domains/physics/shape/registry` | Own exact-once deterministic registration and lookup of portable Physics shapes. |
| `friction-material-kit` | `n:physics:material` | `nexusengine/domains/physics/material/friction` | Normalize portable isotropic and anisotropic physical friction descriptors. |
| `restitution-material-kit` | `n:physics:material` | `nexusengine/domains/physics/material/restitution` | Normalize physical restitution coefficient and activation-threshold descriptors. |
| `density-material-kit` | `n:physics:material` | `nexusengine/domains/physics/material/density` | Normalize positive SI physical mass-density descriptors. |
| `surface-material-kit` | `n:physics:material` | `nexusengine/domains/physics/material/surface` | Normalize renderer-neutral physical surface classification and tags. |
| `material-combine-policy-kit` | `n:physics:material` | `nexusengine/domains/physics/material/combine-policy` | Resolve physical material pairs with deterministic symmetric coefficient-combine policy. |
| `physics-material-kit` | `n:physics:material` | `nexusengine/domains/physics/material/registry` | Own immutable portable physical material records and exact-once registry mutations. |
| `collider-identity-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/identity` | Normalize stable portable Physics collider identity, tags, and metadata. |
| `collider-attachment-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/attachment` | Normalize a collider attachment to public Body and Shape registry identities. |
| `collider-pose-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/pose` | Normalize provider-neutral collider-local position and orientation descriptors. |
| `collider-material-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/material` | Normalize a collider reference to one public Physics material identity. |
| `collision-layer-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/layer` | Normalize one bounded provider-neutral collision layer. |
| `collision-mask-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/mask` | Normalize a deterministic bounded collision-layer set and its portable bit value. |
| `collision-group-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/group` | Normalize a named collision layer-and-mask policy descriptor. |
| `collider-filter-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/filter` | Normalize provider-neutral collider layer, mask, group, and exclusion descriptors. |
| `sensor-collider-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/sensor` | Normalize non-solving sensor semantics independently from collision detection and event dispatch. |
| `trigger-collider-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/trigger` | Normalize event-selection semantics for a sensor-backed trigger collider. |
| `collider-lifecycle-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/lifecycle` | Normalize provider-neutral enabled and disabled collider lifecycle state and commands. |
| `collider-registry-kit` | `n:physics:collider` | `nexusengine/domains/physics/collider/registry` | Own portable collider records, revisions, reference validation, and exact-once mutations. |
| `collision-detection-result-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/result` | Normalize finite portable collision results and stable result ordering. |
| `broad-phase-pair-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/broad-phase-pair` | Normalize, filter, deduplicate, and stably order broad-phase pairs. |
| `spatial-partition-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/spatial-partition` | Own exact-once portable broad-phase proxy records and deterministic bounds queries. |
| `dynamic-tree-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/dynamic-tree` | Build and query deterministic immutable AABB trees from portable proxies. |
| `sweep-and-prune-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/sweep-and-prune` | Generate deterministic broad-phase pairs by sorted-axis interval sweeping. |
| `shape-intersection-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/shape-intersection` | Resolve exact analytic primitive and convex-plane shape intersections. |
| `gjk-detection-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/gjk` | Determine convex support-shape separation or intersection with deterministic GJK simplex evolution. |
| `epa-penetration-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/epa` | Expand an intersecting GJK simplex into deterministic convex penetration witnesses. |
| `continuous-collision-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/continuous-collision` | Compute exact linear sphere-sphere time of impact and reject unsupported sweep pairs. |
| `narrow-phase-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/narrow-phase` | Dispatch supported analytic and convex algorithms into one portable collision result. |
| `broad-phase-kit` | `n:physics:detection` | `nexusengine/domains/physics/detection/broad-phase` | Own canonical Detection discovery and deterministic broad-phase strategy selection. |
| `contact-pair-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-pair` | Normalize proxy order and produce an unambiguous contact key. |
| `contact-point-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-point` | Compute midpoint of paired witnesses. |
| `contact-normal-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-normal` | Normalize finite direction vectors. |
| `contact-manifold-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-manifold` | Combine ordered collision witnesses into a penetration manifold. |
| `contact-persistence-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-persistence` | Diff two contact frames without hidden state. |
| `contact-impulse-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-impulse` | Resolve a normal impulse vector from its scalar magnitude. |
| `contact-enter-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-enter` | Select enter transitions for contact pairs. |
| `contact-stay-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-stay` | Select stay transitions for contact pairs. |
| `contact-exit-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/contact-exit` | Select exit transitions for contact pairs. |
| `sensor-enter-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/sensor-enter` | Select enter transitions for sensor pairs. |
| `sensor-stay-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/sensor-stay` | Select stay transitions for sensor pairs. |
| `sensor-exit-kit` | `n:physics:contact` | `nexusengine/domains/physics/contact/sensor-exit` | Select exit transitions for sensor pairs. |
| `fixed-step-solver-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/fixed-step-solver` | Integrate fixed steps and solve coupled contact and joint islands. |
| `accumulator-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/accumulator` | Partition elapsed time into ticks, remainder and dropped time. |
| `solver-iteration-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/solver-iteration` | Check iteration budgets. |
| `island-solver-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/island-solver` | Partition connected dynamic bodies without joining through static anchors. |
| `constraint-solver-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/constraint-solver` | Project distance, scalar and coupled pair constraints with break measurements. |
| `impulse-solver-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/impulse-solver` | Apply equal and opposite linear impulses. |
| `sequential-impulse-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/sequential-impulse` | Sweep ordered contact rows over shared body state. |
| `contact-resolution-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/contact-resolution` | Resolve normal and friction impulses between two bodies. |
| `positional-correction-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/positional-correction` | Separate penetrations in proportion to inverse mass. |
| `friction-solver-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/friction-solver` | Clamp tangential impulses to the Coulomb bound. |
| `restitution-solver-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/restitution-solver` | Evaluate restitution above a closing speed threshold. |
| `stabilization-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/stabilization` | Remove small velocity noise. |
| `solver-convergence-kit` | `n:physics:solver` | `nexusengine/domains/physics/solver/solver-convergence` | Measure residual approach speeds. |
| `raycast-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/raycast` | Return the first hit on a finite ray. |
| `multi-raycast-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/multi-raycast` | Sort every ray hit by distance and collider identity. |
| `shapecast-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/shapecast` | Cast a sphere over a finite ray. |
| `sweep-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/sweep-query` | Sweep a sphere between endpoints. |
| `overlap-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/overlap-query` | Intersect a query volume against scene shapes. |
| `point-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/point-query` | Select colliders containing a world point. |
| `closest-point-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/closest-point-query` | Locate the nearest point on a solid. |
| `distance-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/distance-query` | Measure distance from a point to the nearest solid. |
| `visibility-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/visibility-query` | Check a finite segment for occlusion. |
| `ground-query-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/ground-query` | Probe downward for the nearest ground hit. |
| `query-filter-kit` | `n:physics:queries` | `nexusengine/domains/physics/queries/query-filter` | Select colliders by layer, exclusion and sensor policy. |
| `ground-contact-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/ground-contact` | Probe downward for support within reach. |
| `slope-contact-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/slope-contact` | Measure walkable slope relative to world up. |
| `terrain-collision-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/terrain-collision` | Adapt a World terrain sample to a support contact. |
| `heightfield-collision-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/heightfield-collision` | Interpolate a triangulated heightfield cell. |
| `mesh-surface-contact-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/mesh-surface-contact` | Find the highest triangle beneath a point. |
| `water-contact-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/water-contact` | Compute submerged height from World water samples. |
| `buoyancy-query-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/buoyancy-query` | Evaluate displaced fluid lift. |
| `drag-response-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/drag-response` | Damp motion relative to a fluid current. |
| `surface-classification-kit` | `n:physics:surfaces` | `nexusengine/domains/physics/surfaces/surface-classification` | Classify terrain support and immersion. |
| `ball-socket-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/ball-socket` | Normalize portable ball-socket constraint descriptors without provider or solver execution. |
| `cone-twist-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/cone-twist` | Normalize portable cone-twist constraint descriptors without provider or solver execution. |
| `distance-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/distance` | Normalize portable bounded-distance constraint descriptors without provider or solver execution. |
| `drive-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/drive` | Normalize portable positional and velocity drive constraint descriptors. |
| `fixed-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/fixed` | Normalize portable fixed constraint descriptors without provider or solver execution. |
| `hinge-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/hinge` | Normalize portable local-axis hinge constraint descriptors. |
| `limit-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/limit` | Normalize portable linear and angular limit constraint descriptors. |
| `motor-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/motor` | Normalize portable bounded motor constraint descriptors. |
| `slider-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/slider` | Normalize portable local-axis slider constraint descriptors. |
| `spring-constraint-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/spring` | Normalize portable linear and angular spring constraint descriptors. |
| `constraint-break-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/break` | Normalize and purely evaluate portable constraint break thresholds. |
| `constraint-registry-kit` | `n:physics:constraints` | `nexusengine/domains/physics/constraints/registry` | Own deterministic portable constraint records, terminal break state, and exact-once mutations. |
| `physics-world-settings-kit` | `n:physics:world` | `nexusengine/domains/physics/world/settings` | Normalize portable Physics coordinate, unit, bounds, and out-of-bounds settings. |
| `gravity-field-kit` | `n:physics:world` | `nexusengine/domains/physics/world/gravity-field` | Own portable deterministic uniform and point-gravity field records and sampling. |
| `force-field-kit` | `n:physics:world` | `nexusengine/domains/physics/world/force-field` | Own portable deterministic non-gravity force and acceleration field records and sampling. |
| `wind-field-kit` | `n:physics:world` | `nexusengine/domains/physics/world/wind-field` | Own portable deterministic physical flow-velocity field records and sampling. |
| `time-scale-kit` | `n:physics:world` | `nexusengine/domains/physics/world/time-scale` | Own portable deterministic Physics-only time-scale records and delta resolution. |
| `simulation-region-kit` | `n:physics:world` | `nexusengine/domains/physics/world/simulation-region` | Own portable physical simulation activation regions and deterministic point resolution. |
| `physics-world-kit` | `n:physics:world` | `nexusengine/domains/physics/world/registry` | Own immutable Physics world records and compose public field, scale, and region capabilities into read-only samples. |
| `policy-kit` | `n:policy` | `nexusengine/domains/policy/guard` | Evaluate declarative runtime safety and permission rules. |
| `presentation-registry-kit` | `n:presentation` | `nexusengine/domains/presentation/registry` | Register renderer-neutral presentation capabilities and descriptors. |
| `presentation-output-kit` | `n:presentation:output` | `nexusengine/domains/presentation/output` | Calculate renderer-neutral surfaces, safe areas, viewports, aspect policy, and render resolution. |
| `animation-descriptor-kit` | `n:presentation:animation` | `nexusengine/domains/presentation/animation` | Manage animation clips, poses, blends, transitions, and timeline descriptors. |
| `rig-transform-kit` | `n:presentation:animation` | `nexusengine/domains/presentation/animation/rig` | Create neutral joint, limb, and rig transform descriptors. |
| `audio-descriptor-kit` | `n:presentation:audio` | `nexusengine/domains/presentation/audio` | Manage renderer-neutral audio cues, mix groups, volume policy, and spatial audio descriptors. |
| `ui-descriptor-kit` | `n:presentation:ui` | `nexusengine/domains/presentation/ui` | Manage renderer-neutral UI, focus, selection, prompt, notification, and accessibility descriptors. |
| `ui-scale-kit` | `n:presentation:ui` | `nexusengine/domains/presentation/ui/scale` | Calculate deterministic reference-resolution and UI scale policy. |
| `speech-contract-kit` | `n:presentation:speech` | `nexusengine/domains/presentation/speech` | Manage provider-neutral speech requests, voices, utterance lifecycle, and synthesis results. |
| `capture-contract-kit` | `n:presentation:capture` | `nexusengine/domains/presentation/capture` | Manage observation requests, view sets, framing, capture jobs, progress, and result contracts. |
| `sky-descriptor-kit` | `n:presentation:sky` | `nexusengine/domains/presentation/sky` | Create generic sky, horizon, atmosphere, cloud, and celestial descriptors. |
| `render-domain-contract-kit` | `n:render` | `nexusengine/domains/render/contract` | Expose the canonical backend-neutral Render ownership and execution-contract boundary. |
| `render-provider-contract-kit` | `n:render:contracts` | `nexusengine/domains/render/provider-contract` | Validate concrete Render providers without executing or retaining provider code or handles. |
| `render-resource-schema-kit` | `n:render:contracts` | `nexusengine/domains/render/resource-schema` | Validate and normalize portable Render resource records without exposing backend handles. |
| `render-frame-schema-kit` | `n:render:contracts` | `nexusengine/domains/render/frame-schema` | Validate and normalize portable Render frame execution records. |
| `render-pass-schema-kit` | `n:render:contracts` | `nexusengine/domains/render/pass-schema` | Validate and normalize resolved provider-facing Render pass records without owning Presentation graph planning. |
| `shader-schema-kit` | `n:render:contracts` | `nexusengine/domains/render/shader-schema` | Validate and normalize portable shader-interface records shared by Render providers. |
| `render-event-schema-kit` | `n:render:contracts` | `nexusengine/domains/render/event-schema` | Validate and normalize ordered portable Render lifecycle and execution events. |
| `render-installation-kit` | `n:render:lifecycle` | `nexusengine/domains/render/lifecycle/installation` | Own the aggregate phase, provider generation and controlled handover status for one Render composition. |
| `render-startup-kit` | `n:render:lifecycle` | `nexusengine/domains/render/lifecycle/startup` | Own deterministic startup requests and provider-readiness receipts. |
| `render-shutdown-kit` | `n:render:lifecycle` | `nexusengine/domains/render/lifecycle/shutdown` | Own deterministic provider shutdown requests and completion receipts. |
| `render-recovery-kit` | `n:render:lifecycle` | `nexusengine/domains/render/lifecycle/recovery` | Coordinate deterministic recovery from a failed Render provider lifecycle without owning provider repair execution. |
| `render-reset-kit` | `n:render:lifecycle` | `nexusengine/domains/render/lifecycle/reset` | Reset composed Render lifecycle state atomically through public capability APIs. |
| `render-snapshot-kit` | `n:render:lifecycle` | `nexusengine/domains/render/lifecycle/snapshot` | Capture and atomically restore portable snapshots of composed Render lifecycle state. |
| `render-device-contract-kit` | `n:render:device` | `nexusengine/domains/render/device/contract` | Define the portable identity and ownership boundary for one Render device. |
| `device-feature-kit` | `n:render:device` | `nexusengine/domains/render/device/feature` | Own canonical Render device feature declarations and deterministic requirement negotiation. |
| `device-limit-kit` | `n:render:device` | `nexusengine/domains/render/device/limit` | Own portable Render device limit profiles and deterministic requirement checks. |
| `device-capability-kit` | `n:render:device` | `nexusengine/domains/render/device/capability` | Compose a portable Render device identity, feature set, and limit profile into one capability record. |
| `device-memory-kit` | `n:render:device` | `nexusengine/domains/render/device/memory` | Own portable memory budgets, semantic reservations, and exact-once accounting receipts. |
| `device-queue-kit` | `n:render:device` | `nexusengine/domains/render/device/queue` | Own logical Render queue descriptors and exact-once submission and completion receipts. |
| `device-lifecycle-kit` | `n:render:device` | `nexusengine/domains/render/device/lifecycle` | Own portable acquisition, readiness, loss, failure, recovery, and release state for one selected Render device. |
| `device-loss-kit` | `n:render:device` | `nexusengine/domains/render/device/loss` | Own exact-once Render device loss incidents and externally proven resolution records. |
| `device-diagnostics-kit` | `n:render:device` | `nexusengine/domains/render/device/diagnostics` | Project deterministic read-only diagnostics from public Render device capabilities. |
| `render-surface-kit` | `n:render:surface` | `nexusengine/domains/render/surface/render-surface` | Own portable base Render surface descriptors and exact-once lifecycle records. |
| `surface-format-kit` | `n:render:surface` | `nexusengine/domains/render/surface/format` | Own portable color, depth, alpha, sample, and HDR surface format selections. |
| `window-surface-kit` | `n:render:surface` | `nexusengine/domains/render/surface/window` | Own portable window-surface descriptors without host window handles or platform transitions. |
| `offscreen-surface-kit` | `n:render:surface` | `nexusengine/domains/render/surface/offscreen` | Own portable offscreen layer, sample, and usage policy while base Surface owns dimensions. |
| `swapchain-surface-kit` | `n:render:surface` | `nexusengine/domains/render/surface/swapchain` | Own portable swapchain requests without creating GPU swapchains or provider handles. |
| `viewport-kit` | `n:render:surface` | `nexusengine/domains/render/surface/viewport` | Own bounded portable viewport regions and depth ranges. |
| `scissor-kit` | `n:render:surface` | `nexusengine/domains/render/surface/scissor` | Own bounded portable scissor regions without issuing provider commands. |
| `resize-kit` | `n:render:surface` | `nexusengine/domains/render/surface/resize` | Own portable resize intents without mutating host or provider surfaces. |
| `fullscreen-kit` | `n:render:surface` | `nexusengine/domains/render/surface/fullscreen` | Own portable fullscreen enter and exit intents without platform execution. |
| `render-resource-contract-kit` | `n:render:resource` | `nexusengine/domains/render/resource/contract` | Define portable Render execution-resource identity, lifecycle, operation, and provider receipt contracts. |
| `resource-identity-kit` | `n:render:resource` | `nexusengine/domains/render/resource/identity` | Own deterministic Render execution-resource identities, revisions, and dependency lineage. |
| `resource-state-kit` | `n:render:resource` | `nexusengine/domains/render/resource/state` | Define portable Render resource phases and legal lifecycle transitions. |
| `resource-reference-kit` | `n:render:resource` | `nexusengine/domains/render/resource/reference` | Own exact, portable references to Render execution-resource identities. |
| `resource-integrity-kit` | `n:render:resource` | `nexusengine/domains/render/resource/integrity` | Record portable integrity comparisons for exact Render resource identities. |
| `resource-cache-kit` | `n:render:resource` | `nexusengine/domains/render/resource/cache` | Index reusable provider resources by exact portable content identity and deterministic access order. |
| `resource-budget-kit` | `n:render:resource` | `nexusengine/domains/render/resource/budget` | Map exact Render resource identities to existing Device Memory reservations without duplicating capacity authority. |
| `resource-upload-kit` | `n:render:resource` | `nexusengine/domains/render/resource/upload` | Record exact Render resource upload requests, provider receipts, and failures against completed Device Queue submissions. |
| `resource-release-kit` | `n:render:resource` | `nexusengine/domains/render/resource/release` | Record exact Render resource release requests, provider receipts, and failures after reference safety checks. |
| `resource-lifecycle-kit` | `n:render:resource` | `nexusengine/domains/render/resource/lifecycle` | Own the portable lifecycle state of exact Render resource identities using explicit upload and release receipts. |
| `buffer-resource-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/resource` | Own portable logical Buffer records, exact content revisions, and bounded provider update receipts. |
| `buffer-layout-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/layout` | Own explicit portable Buffer field formats, member offsets, alignments, and stride. |
| `vertex-buffer-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/vertex` | Own logical Vertex Buffer views with exact resource, layout, count, and range validation. |
| `index-buffer-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/index` | Own logical Index Buffer views with exact resource, format, count, alignment, and range validation. |
| `uniform-buffer-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/uniform` | Own logical Uniform Buffer ranges with exact layout, size, and explicit dynamic-alignment validation. |
| `storage-buffer-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/storage` | Own logical Storage Buffer ranges with explicit access, layout, element-count, and range validation. |
| `instance-buffer-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/instance` | Own logical Instance Buffer views with exact resource, layout, count, and range validation. |
| `indirect-buffer-kit` | `n:render:buffer` | `nexusengine/domains/render/buffer/indirect` | Own logical Indirect Buffer command ranges with exact type, count, stride, alignment, and range validation. |
| `texture-format-kit` | `n:render:texture` | `nexusengine/domains/render/texture/format` | Own portable Texture format aspects, block layout, and provider-neutral capability declarations. |
| `texture-resource-kit` | `n:render:texture` | `nexusengine/domains/render/texture/resource` | Own exact logical Texture records derived from canonical Render Resource identities and portable formats. |
| `texture-2d-kit` | `n:render:texture` | `nexusengine/domains/render/texture/2d` | Own logical 2D Texture views with exact identity and mip-range validation. |
| `texture-cube-kit` | `n:render:texture` | `nexusengine/domains/render/texture/cube` | Own logical Cube Texture views with exact identity, six-face, and mip-range validation. |
| `texture-array-kit` | `n:render:texture` | `nexusengine/domains/render/texture/array` | Own logical 2D Texture Array views with exact identity, layer-range, and mip-range validation. |
| `render-target-texture-kit` | `n:render:texture` | `nexusengine/domains/render/texture/render-target` | Own logical color attachment Texture views with exact format and subresource qualification. |
| `depth-texture-kit` | `n:render:texture` | `nexusengine/domains/render/texture/depth` | Own logical depth-stencil Texture views with exact aspect, format, and subresource qualification. |
| `shadow-texture-kit` | `n:render:texture` | `nexusengine/domains/render/texture/shadow` | Own provider-neutral shadow-readable depth views without owning authored shadow policy or execution. |
| `mipmap-kit` | `n:render:texture` | `nexusengine/domains/render/texture/mipmap` | Own explicit portable Texture mip-chain plans with exact contiguous levels and source identities. |
| `texture-stream-kit` | `n:render:texture` | `nexusengine/domains/render/texture/stream` | Own exact Texture subresource stream requests and portable provider completion or failure receipts. |
| `texture-residency-kit` | `n:render:texture` | `nexusengine/domains/render/texture/residency` | Own desired and proven resident Texture subresources derived from completed stream receipts. |
| `shader-contract-kit` | `n:render:shader` | `nexusengine/domains/render/shader/contract` | Define the canonical provider-neutral Shader execution boundary and stage topology. |
| `shader-language-kit` | `n:render:shader` | `nexusengine/domains/render/shader/language` | Own portable Shader language capabilities, source kinds, stages, and feature requirements. |
| `shader-source-kit` | `n:render:shader` | `nexusengine/domains/render/shader/source` | Own immutable text or binary Shader source revisions and exact integrity. |
| `shader-include-kit` | `n:render:shader` | `nexusengine/domains/render/shader/include` | Own immutable Shader include records and a deterministic acyclic dependency graph. |
| `shader-module-kit` | `n:render:shader` | `nexusengine/domains/render/shader/module` | Own one portable Shader stage module, entry point, and exact source closure. |
| `shader-program-kit` | `n:render:shader` | `nexusengine/domains/render/shader/program` | Own linked portable Shader program topology and its canonical interface. |
| `shader-variant-kit` | `n:render:shader` | `nexusengine/domains/render/shader/variant` | Own exact Shader define and specialization selections with deterministic identity. |
| `shader-permutation-kit` | `n:render:shader` | `nexusengine/domains/render/shader/permutation` | Own bounded deterministic Shader permutation axes and read-only expansion. |
| `shader-error-kit` | `n:render:shader` | `nexusengine/domains/render/shader/error` | Normalize portable Shader diagnostics without owning compiler execution or repair. |
| `shader-compile-kit` | `n:render:shader` | `nexusengine/domains/render/shader/compile` | Own exact-once logical Shader compile requests and provider completion or failure receipts. |
| `shader-reflection-kit` | `n:render:shader` | `nexusengine/domains/render/shader/reflection` | Validate normalized provider reflection against the completed compile and program interface. |
| `shader-cache-kit` | `n:render:shader` | `nexusengine/domains/render/shader/cache` | Link completed Shader compiles to resident shader-program Render Resources and select deterministic eviction candidates. |
| `mesh-resource-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/mesh-resource` | Build an indexed triangle resource with validated ranges. |
| `vertex-layout-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/vertex-layout` | Validate vertex semantics against logical buffer layouts. |
| `index-layout-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/index-layout` | Choose an index format and verify vertex bounds. |
| `submesh-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/submesh` | Validate material partitions on triangle boundaries. |
| `morph-target-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/morph-target` | Apply weighted vertex offsets. |
| `skinning-buffer-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/skinning-buffer` | Validate joint references and normalize skin influences. |
| `instance-geometry-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/instance-geometry` | Prepare finite per-instance transform matrices. |
| `terrain-geometry-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/terrain-geometry` | Triangulate a regular height grid with upward winding. |
| `geometry-validation-kit` | `n:render:geometry` | `nexusengine/domains/render/geometry/geometry-validation` | Report portable bounds and triangle counts or diagnostic failure. |
| `light-baking-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/light-baking` | Bake occluded direct and energy-bounded multi-bounce diffuse lighting samples. |
| `irradiance-probe-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/irradiance-probe` | Sample a world-space irradiance lattice. |
| `light-blending-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/light-blending` | Blend linear light samples by weight. |
| `light-binding-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/light-binding` | Bind diffuse Material parameters to a light set. |
| `directional-light-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/directional-light` | Sample directional irradiance. |
| `point-light-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/point-light` | Sample range-limited point lighting. |
| `spot-light-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/spot-light` | Sample conical spot lighting. |
| `area-light-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/area-light` | Integrate rectangular emitters by quadrature. |
| `ambient-light-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/ambient-light` | Sample ambient irradiance. |
| `light-cluster-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/light-cluster` | Partition finite lights across cluster volumes. |
| `shadow-caster-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/shadow-caster` | Select eligible shadow casters. |
| `shadow-map-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/shadow-map` | Compare receiver depth with a shadow texel. |
| `cascaded-shadow-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/cascaded-shadow` | Select a depth cascade. |
| `contact-shadow-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/contact-shadow` | Evaluate contact visibility along a depth trace. |
| `light-culling-kit` | `n:render:lighting` | `nexusengine/domains/render/lighting/light-culling` | Cull lights against bounding spheres. |
| `frame-lifecycle-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-lifecycle` | Validate frame state transitions. |
| `frame-request-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-request` | Normalize a frame request. |
| `frame-context-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-context` | Acquire a frame within a device generation. |
| `frame-command-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-command` | Record an ordered draw command. |
| `frame-timing-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-timing` | Calculate elapsed frame time. |
| `frame-pacing-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-pacing` | Compute a presentation deadline. |
| `frame-budget-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-budget` | Measure overrun against a refresh rate. |
| `frame-fence-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-fence` | Reject a stale completion fence. |
| `frame-submit-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-submit` | Seal a frame for submission. |
| `frame-present-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-present` | Present a completed frame once. |
| `context-loss-kit` | `n:render:frame` | `nexusengine/domains/render/frame/context-loss` | Invalidate work on a lost device. |
| `frame-recovery-kit` | `n:render:frame` | `nexusengine/domains/render/frame/frame-recovery` | Recover a lost context with a fresh generation. |
| `scene-render-state-kit` | `n:render:scene` | `nexusengine/domains/render/scene/scene-render-state` | Apply a validated scene delta. |
| `scene-instance-kit` | `n:render:scene` | `nexusengine/domains/render/scene/scene-instance` | Validate one drawable instance. |
| `scene-layer-kit` | `n:render:scene` | `nexusengine/domains/render/scene/scene-layer` | Select a layer by name. |
| `scene-sort-kit` | `n:render:scene` | `nexusengine/domains/render/scene/scene-sort` | Order opaque and transparent scene content. |
| `scene-batch-kit` | `n:render:scene` | `nexusengine/domains/render/scene/scene-batch` | Build ordered draw groups. |
| `instance-batch-kit` | `n:render:scene` | `nexusengine/domains/render/scene/instance-batch` | Flush a compatible group through the batch service. |
| `static-batch-kit` | `n:render:scene` | `nexusengine/domains/render/scene/static-batch` | Select static instances. |
| `dynamic-batch-kit` | `n:render:scene` | `nexusengine/domains/render/scene/dynamic-batch` | Select moving instances. |
| `transparent-sort-kit` | `n:render:scene` | `nexusengine/domains/render/scene/transparent-sort` | Order translucent instances back to front. |
| `opaque-sort-kit` | `n:render:scene` | `nexusengine/domains/render/scene/opaque-sort` | Order opaque instances front to back. |
| `render-order-kit` | `n:render:scene` | `nexusengine/domains/render/scene/render-order` | Resolve layer priority and transparency order. |
| `animation-render-state-kit` | `n:render:animation` | `nexusengine/domains/render/animation/animation-render-state` | Evaluate visible poses at the current sample time. |
| `pose-upload-kit` | `n:render:animation` | `nexusengine/domains/render/animation/pose-upload` | Encode affine pose matrices for upload. |
| `skinning-render-kit` | `n:render:animation` | `nexusengine/domains/render/animation/skinning-render` | Apply weighted affine skinning. |
| `skeletal-buffer-kit` | `n:render:animation` | `nexusengine/domains/render/animation/skeletal-buffer` | Build joint palettes from world and inverse bind transforms. |
| `morph-render-kit` | `n:render:animation` | `nexusengine/domains/render/animation/morph-render` | Apply a stack of morph targets. |
| `blend-render-kit` | `n:render:animation` | `nexusengine/domains/render/animation/blend-render` | Blend corresponding vertex positions. |
| `gpu-animation-kit` | `n:render:animation` | `nexusengine/domains/render/animation/gpu-animation` | Prepare normalized GPU joint and weight attributes. |
| `animation-culling-kit` | `n:render:animation` | `nexusengine/domains/render/animation/animation-culling` | Decide animation work from view visibility. |
| `particle-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/particle-render` | Evaluate live particle positions. |
| `trail-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/trail-render` | Build an indexed trail ribbon. |
| `decal-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/decal-render` | Project a decal inside local bounds. |
| `billboard-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/billboard-render` | Construct a camera-facing quad. |
| `foliage-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/foliage-render` | Displace foliage with a weighted wind phase. |
| `volumetric-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/volumetric-render` | Integrate volume transmittance. |
| `fog-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/fog-render` | Mix fog by optical depth. |
| `cloud-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/cloud-render` | Composite cloud density layers. |
| `water-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/water-render` | Shade a water surface with Fresnel reflection. |
| `terrain-render-kit` | `n:render:effects` | `nexusengine/domains/render/effects/terrain-render` | Build terrain geometry with vertex slope attributes. |
| `presentation-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/presentation-render-bridge` | Evaluate presentation render bridge for published world and view projections. |
| `object-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/object-render-bridge` | Evaluate object render bridge for published world and view projections. |
| `world-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/world-render-bridge` | Evaluate world render bridge for published world and view projections. |
| `asset-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/asset-render-bridge` | Evaluate asset render bridge for published world and view projections. |
| `camera-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/camera-render-bridge` | Evaluate camera render bridge for published world and view projections. |
| `animation-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/animation-render-bridge` | Evaluate animation render bridge for published world and view projections. |
| `lighting-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/lighting-render-bridge` | Evaluate lighting render bridge for published world and view projections. |
| `sky-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/sky-render-bridge` | Evaluate sky render bridge for published world and view projections. |
| `terrain-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/terrain-render-bridge` | Evaluate terrain render bridge for published world and view projections. |
| `water-render-bridge-kit` | `n:render:bridge` | `nexusengine/domains/render/bridge/water-render-bridge` | Evaluate water render bridge for published world and view projections. |
| `render-capture-kit` | `n:render:capture` | `nexusengine/domains/render/capture/render-capture` | Evaluate render capture for portable RGBA frame extraction. |
| `screenshot-kit` | `n:render:capture` | `nexusengine/domains/render/capture/screenshot` | Evaluate screenshot for portable RGBA frame extraction. |
| `video-frame-kit` | `n:render:capture` | `nexusengine/domains/render/capture/video-frame` | Evaluate video frame for portable RGBA frame extraction. |
| `multi-view-capture-kit` | `n:render:capture` | `nexusengine/domains/render/capture/multi-view-capture` | Evaluate multi view capture for portable RGBA frame extraction. |
| `render-readback-kit` | `n:render:capture` | `nexusengine/domains/render/capture/render-readback` | Evaluate render readback for portable RGBA frame extraction. |
| `capture-integrity-kit` | `n:render:capture` | `nexusengine/domains/render/capture/capture-integrity` | Evaluate capture integrity for portable RGBA frame extraction. |
| `render-capability-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-capability-report` | Evaluate render capability report for observed rendering metrics. |
| `render-device-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-device-report` | Evaluate render device report for observed rendering metrics. |
| `render-resource-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-resource-report` | Evaluate render resource report for observed rendering metrics. |
| `render-frame-proof-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-frame-proof` | Evaluate render frame proof for observed rendering metrics. |
| `render-pass-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-pass-report` | Evaluate render pass report for observed rendering metrics. |
| `render-shader-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-shader-report` | Evaluate render shader report for observed rendering metrics. |
| `render-memory-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-memory-report` | Evaluate render memory report for observed rendering metrics. |
| `render-performance-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-performance` | Evaluate render performance for observed rendering metrics. |
| `render-gpu-timing-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-gpu-timing` | Evaluate render gpu timing for observed rendering metrics. |
| `render-error-report-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-error-report` | Evaluate render error report for observed rendering metrics. |
| `render-debug-draw-kit` | `n:render:diagnostics` | `nexusengine/domains/render/diagnostics/render-debug-draw` | Evaluate render debug draw for observed rendering metrics. |
| `postprocess-graph-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/postprocess-graph` | Evaluate postprocess graph for portable image processing. |
| `tone-map-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/tone-map` | Evaluate tone map for portable image processing. |
| `color-grade-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/color-grade` | Evaluate color grade for portable image processing. |
| `bloom-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/bloom` | Evaluate bloom for portable image processing. |
| `ambient-occlusion-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/ambient-occlusion` | Evaluate ambient occlusion for portable image processing. |
| `screen-space-reflection-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/screen-space-reflection` | Evaluate screen space reflection for portable image processing. |
| `motion-blur-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/motion-blur` | Evaluate motion blur for portable image processing. |
| `depth-of-field-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/depth-of-field` | Evaluate depth of field for portable image processing. |
| `temporal-upscale-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/temporal-upscale` | Evaluate temporal upscale for portable image processing. |
| `anti-aliasing-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/anti-aliasing` | Evaluate anti aliasing for portable image processing. |
| `postprocess-debug-kit` | `n:render:postprocess` | `nexusengine/domains/render/postprocess/postprocess-debug` | Evaluate postprocess debug for portable image processing. |
| `render-provider-registry-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-registry` | Evaluate render provider registry for render backend admission and selection. |
| `render-provider-selection-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-selection` | Evaluate render provider selection for render backend admission and selection. |
| `render-provider-capability-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-capability` | Evaluate render provider capability for render backend admission and selection. |
| `render-provider-health-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-health` | Evaluate render provider health for render backend admission and selection. |
| `render-provider-fallback-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-fallback` | Evaluate render provider fallback for render backend admission and selection. |
| `render-provider-version-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-version` | Evaluate render provider version for render backend admission and selection. |
| `render-provider-integrity-kit` | `n:render:provider` | `nexusengine/domains/render/provider/render-provider-integrity` | Evaluate render provider integrity for render backend admission and selection. |
| `xr-render-device-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-render-device` | Evaluate xr render device for portable XR frame and swapchain contracts. |
| `xr-view-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-view` | Evaluate xr view for portable XR frame and swapchain contracts. |
| `xr-swapchain-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-swapchain` | Evaluate xr swapchain for portable XR frame and swapchain contracts. |
| `xr-frame-timing-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-frame-timing` | Evaluate xr frame timing for portable XR frame and swapchain contracts. |
| `xr-compositor-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-compositor` | Validate stereo frame submissions and compose ready XR swapchain images. |
| `xr-foveation-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-foveation` | Evaluate xr foveation for portable XR frame and swapchain contracts. |
| `xr-multiview-kit` | `n:render:xr` | `nexusengine/domains/render/xr/xr-multiview` | Evaluate xr multiview for portable XR frame and swapchain contracts. |
| `render-visibility-query-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/render-visibility-query` | Union visible views for a bounded scene instance. |
| `frustum-culling-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/frustum-culling` | Test spheres and batches of axis-aligned boxes against clip planes. |
| `occlusion-culling-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/occlusion-culling` | Apply per-view occlusion evidence. |
| `portal-culling-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/portal-culling` | Traverse open directed portals. |
| `distance-culling-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/distance-culling` | Test distance to the nearest extent. |
| `layer-culling-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/layer-culling` | Intersect layer masks. |
| `lod-selection-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/lod-selection` | Select distance detail tier. |
| `impostor-selection-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/impostor-selection` | Choose a far-distance impostor. |
| `visibility-cache-kit` | `n:render:visibility` | `nexusengine/domains/render/visibility/visibility-cache` | Key visibility results by scene and view state. |
| `render-pass-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/render-pass` | Normalize a render pass contract. |
| `render-graph-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/render-graph` | Compile ordered passes and attachment bindings. |
| `render-graph-validation-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/render-graph-validation` | Inspect dependencies and resource compatibility. |
| `render-attachment-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/render-attachment` | Validate a typed render attachment. |
| `color-attachment-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/color-attachment` | Validate a color target. |
| `depth-attachment-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/depth-attachment` | Validate a depth target. |
| `stencil-attachment-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/stencil-attachment` | Validate a stencil target. |
| `resolve-attachment-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/resolve-attachment` | Validate multisample resolve compatibility. |
| `pipeline-state-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/pipeline-state` | Assemble pipeline state. |
| `depth-state-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/depth-state` | Validate depth comparison and write state. |
| `stencil-state-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/stencil-state` | Validate stencil operations and reference. |
| `blend-state-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/blend-state` | Normalize color blending policy. |
| `raster-state-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/raster-state` | Validate raster face orientation. |
| `culling-state-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/culling-state` | Select culled faces. |
| `polygon-offset-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/polygon-offset` | Validate polygon depth bias. |
| `pipeline-cache-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline/pipeline-cache` | Key and deduplicate immutable pipeline states. |
| `render-layer-graph-kit` | `n:render:pipeline` | `nexusengine/domains/render/pipeline` | Validate renderer-neutral render layers, dependencies, and pass ordering. |
| `render-batch-kit` | `n:render:batch` | `nexusengine/domains/render/batch` | Own portable instance batch state, capacity, cell updates and flush records. |
| `runtime-lifecycle-kit` | `n:runtime` | `nexusengine/domains/runtime/lifecycle` | Own deterministic runtime lifecycle and Kit installation receipts. |
| `realtime-runtime-kit` | `n:runtime:realtime` | `nexusengine/domains/runtime/realtime` | Deliver events and provide realtime surfaces, frame context and phase execution. |
| `runtime-data-kit` | `n:runtime:data` | `nexusengine/domains/runtime/data` | Provide deterministic schemas, snapshots, selectors, migrations, and data envelopes. |
| `transaction-ledger-kit` | `n:runtime:transaction` | `nexusengine/domains/runtime/transaction` | Record repeat-safe operation keys and immutable transaction receipts. |
| `persistence-contract-kit` | `n:runtime:persistence` | `nexusengine/domains/runtime/persistence` | Describe save/load targets, slots, recovery records, and persistence adapter contracts. |
| `runtime-sequence-kit` | `n:runtime:sequence` | `nexusengine/domains/runtime/sequence` | Lint and execute typed compositions with optional recording and verified replay. |
| `runtime-startup-kit` | `n:runtime:startup` | `nexusengine/domains/runtime/startup` | Coordinate deterministic startup preparation and readiness receipts. |
| `schedule-kit` | `n:runtime:schedule` | `nexusengine/domains/runtime/schedule` | Advance deterministic repeatable and one-shot elapsed-time schedules without losing residual time. |
| `observation-history-kit` | `n:runtime:data:observation` | `nexusengine/domains/runtime/data/observation` | Retain bounded committed portable observations with deterministic identity and replay checks. |
| `simulation-state-kit` | `n:simulation` | `nexusengine/domains/simulation/runtime` | Manage deterministic simulation objectives, resources, hazards, timers, and resolution receipts. |
| `simulation-physics-contract-kit` | `n:simulation:physics` | `nexusengine/domains/simulation/physics` | Adapt simulation descriptors and queries to the canonical Physics provider contract. |
| `articulated-physics-kit` | `n:simulation:physics:articulated` | `nexusengine/domains/simulation/physics/articulated` | Manage backend-neutral articulated body topology and joint dynamics state. |
| `motion-contract-kit` | `n:simulation:motion` | `nexusengine/domains/simulation/motion` | Manage intent-to-motion descriptors, trajectories, velocity state, and movement policies. |
| `two-bone-ik-kit` | `n:simulation:motion` | `nexusengine/domains/simulation/motion/two-bone-ik` | Solve deterministic two-bone inverse-kinematics poses. |
| `articulated-motion-kit` | `n:simulation:motion:articulated` | `nexusengine/domains/simulation/motion/articulated` | Create target poses, joint limits, articulation plans, and drive requests. |
| `articulated-motion-drive-adapter-kit` | `n:simulation:physics:articulated` | `nexusengine/domains/simulation/adapters/articulated-drive` | Translate articulated motion plans into backend-neutral physics drive requests. |
| `particle-system-kit` | `n:simulation:particles` | `nexusengine/domains/simulation/particles` | Own deterministic particle life, nested effect instances and tick-triggered events. |
| `action-locomotion-kit` | `n:simulation:motion:locomotion` | `nexusengine/domains/simulation/motion/locomotion` | Convert action commands into deterministic renderer-neutral Motion intents and locomotion frames. |
| `vehicle-dynamics-kit` | `n:simulation:motion:vehicle` | `nexusengine/domains/simulation/motion/vehicle` | Advance deterministic vehicle motion, boost, bounds, and impact state without owning surface policy. |
| `world-contact-kit` | `n:simulation:physics:world-contact` | `nexusengine/domains/simulation/physics/world-contact` | Resolve portable world contact, slope, impact, stability, and correction records without implementing a physics backend. |
| `soft-respawn-kit` | `n:simulation:recovery:soft-respawn` | `nexusengine/domains/simulation/recovery/soft-respawn` | Produce exact-once coherent subject recovery records at configured portable points. |
| `economy-account-kit` | `n:simulation:economy:accounts` | `nexusengine/domains/simulation/economy/accounts` | Own finite account balances and exact-once portable economy transaction records. |
| `cargo-manifest-kit` | `n:simulation:economy:cargo` | `nexusengine/domains/simulation/economy/cargo` | Own portable cargo inventory, capacity, condition, pickup, deposit, and quota state. |
| `facility-operations-kit` | `n:simulation:operations:facility` | `nexusengine/domains/simulation/operations/facility` | Own deterministic facility capacity, condition, status, cycle, and portable output receipts. |
| `occupant-flow-kit` | `n:simulation:operations:occupant-flow` | `nexusengine/domains/simulation/operations/occupant-flow` | Own deterministic occupant spawning, patience, service, and abandonment state. |
| `transport-route-kit` | `n:simulation:operations:transport-route` | `nexusengine/domains/simulation/operations/transport-route` | Own deterministic stops, carriers, capacity, calls, travel progress, and arrival receipts. |
| `hazard-field-kit` | `n:simulation:hazard-field` | `nexusengine/domains/simulation/hazard-field` | Own deterministic bounded hazards, verified spawn identities, motion, and read-only collision queries. |
| `pursuit-pressure-kit` | `n:simulation:pursuit-pressure` | `nexusengine/domains/simulation/pursuit-pressure` | Own coherent pursuit distance, warning bands, caught state, recovery, and transition history. |
| `lifecycle-progression-kit` | `n:simulation:progression:lifecycle` | `nexusengine/domains/simulation/progression/lifecycle` | Own prerequisite-gated lifecycle start, timing, completion, and portable effect descriptors. |
| `locomotion-contact-response-adapter-kit` | `n:simulation:motion:locomotion` | `nexusengine/domains/simulation/adapters/locomotion-contact-response` | Translate Locomotion frames and World Contact results into corrected Motion frames without owning either state. |
| `vehicle-water-response-adapter-kit` | `n:simulation:motion:vehicle` | `nexusengine/domains/simulation/adapters/vehicle-water-response` | Translate Vehicle state and Water Surface queries into portable drag, current, and buoyancy responses. |
| `lifecycle-economy-adapter-kit` | `n:simulation:progression:lifecycle` | `nexusengine/domains/simulation/adapters/lifecycle-economy` | Translate accepted Lifecycle costs and Economy effects into exact-once Economy transactions. |
| `lifecycle-facility-adapter-kit` | `n:simulation:progression:lifecycle` | `nexusengine/domains/simulation/adapters/lifecycle-facility` | Translate accepted Lifecycle facility effects into exact-once Facility Operations commands. |
| `facility-economy-adapter-kit` | `n:simulation:operations:facility` | `nexusengine/domains/simulation/adapters/facility-economy` | Translate Facility output and upkeep receipts into exact-once Economy transactions. |
| `spatial-contract-kit` | `n:spatial` | `nexusengine/domains/spatial/contracts` | Describe transforms, bounds, zones, spaces, and spatial query requests. |
| `spatial-angle-math-kit` | `n:spatial` | `nexusengine/domains/spatial/angle-math` | Normalize, compare, and interpolate angular values. |
| `spatial-vector-math-kit` | `n:spatial` | `nexusengine/domains/spatial/vector-math` | Create and operate on renderer-neutral vector values. |
| `spatial-transform-math-kit` | `n:spatial` | `nexusengine/domains/spatial/transform-math` | Calculate deterministic transforms, bases, interpolation, and planar projections. |
| `spatial-quaternion-math-kit` | `n:spatial` | `nexusengine/domains/spatial/quaternion-math` | Create, compose, normalize, rotate, and interpolate quaternions. |
| `spatial-scale-kit` | `n:spatial:scale` | `nexusengine/domains/spatial/scale` | Manage deterministic subject scale, scale anchors, proximity bands, and scale transitions. |
| `spatial-noise-kit` | `n:spatial:noise` | `nexusengine/domains/spatial/noise` | Seeded lattice, simplex and cellular noise. |
| `spatial-fractal-kit` | `n:spatial:fractal` | `nexusengine/domains/spatial/fractal` | Weighted multiscale scalar compositions. |
| `spatial-distance-kit` | `n:spatial:distance` | `nexusengine/domains/spatial/distance` | Classified distance primitives and constructive operations. |
| `spatial-distortion-kit` | `n:spatial:distortion` | `nexusengine/domains/spatial/distortion` | Coordinate mappings and domain deformation. |
| `spatial-field-kit` | `n:spatial:field` | `nexusengine/domains/spatial/field` | Scalar and vector fields and differential operators. |
| `spatial-sampling-kit` | `n:spatial:sampling` | `nexusengine/domains/spatial/sampling` | Bounded point, grid, volume and stream sampling. |
| `spatial-layout-kit` | `n:spatial:layout` | `nexusengine/domains/spatial/layout` | Store validated arrangement descriptions and resolve explicit, row, column and grid placements without moving scene objects. |
| `world-state-kit` | `n:world` | `nexusengine/domains/world/runtime` | Manage world identity, cells, partitions, surfaces, and deterministic assembly state. |
| `scene-lifecycle-kit` | `n:world:scene` | `nexusengine/domains/world/scene` | Manage host-neutral scene identity, lifecycle, transitions, bindings, and snapshots. |
| `weather-state-kit` | `n:world:weather` | `nexusengine/domains/world/weather` | Manage deterministic weather conditions, tendencies, regions, and sampling. |
| `layered-weather-kit` | `n:world:weather` | `nexusengine/domains/world/weather/layers` | Compose and evolve deterministic altitude-aware weather layers. |
| `world-foundation-kit` | `n:world:foundation` | `nexusengine/domains/world/foundation` | Compose deterministic world foundation definitions, contributions, sampling, and cell resolution. |
| `world-feature-kit` | `n:world:feature` | `nexusengine/domains/world/feature` | Manage semantic world feature definitions, registry, lifecycle, queries, and composition. |
| `semantic-world-feature-kit` | `n:world:feature` | `nexusengine/domains/world/feature/semantic` | Create one semantic world feature Domain Service Kit from a bounded feature specification. |
| `landform-feature-kit` | `n:world:feature:landform` | `nexusengine/domains/world/feature/landform` | Create semantic elevation and landform feature descriptors and lifecycle state. |
| `hydrology-feature-kit` | `n:world:feature:hydrology` | `nexusengine/domains/world/feature/hydrology` | Create semantic watershed, water path, water body, and wetland feature descriptors. |
| `ecology-feature-kit` | `n:world:feature:ecology` | `nexusengine/domains/world/feature/ecology` | Create semantic biome, habitat, vegetation-region, and ecotone feature descriptors. |
| `settlement-feature-kit` | `n:world:feature:settlement` | `nexusengine/domains/world/feature/settlement` | Create semantic settlement, route, structure, and infrastructure feature descriptors. |
| `atmosphere-feature-kit` | `n:world:feature:atmosphere` | `nexusengine/domains/world/feature/atmosphere` | Create semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors. |
| `navmesh-kit` | `n:world:navigation:navmesh` | `nexusengine/domains/world/navigation/navmesh` | Build deterministic 2D navigation meshes and portable 3D waypoint graphs from walkability. |
| `pathfinding-kit` | `n:world:navigation:pathfinding` | `nexusengine/domains/world/navigation/pathfinding` | Resolve deterministic A* path requests over portable grid and navigation graph adapters. |
| `route-field-kit` | `n:world:navigation:route-field` | `nexusengine/domains/world/navigation/route-field` | Manage reusable route marker and corridor descriptors plus pure proximity queries. |
| `landmark-guidance-kit` | `n:world:navigation:landmark-guidance` | `nexusengine/domains/world/navigation/landmark-guidance` | Manage deterministic landmark discovery, reach, completion, priority, and proximity state. |
| `procedural-generation-kit` | `n:world:generation` | `nexusengine/domains/world/generation` | Generate deterministic regions, plots, vegetation sites, connected roads, shore access, and walkability from seeded configuration and terrain. |
| `terrain-kit` | `n:world:terrain` | `nexusengine/domains/world/terrain` | Evaluate deterministic terrain layers and manage portable sampled terrain cells without rendering ownership. |
| `water-surface-kit` | `n:world:water-surface` | `nexusengine/domains/world/water-surface` | Manage renderer-neutral water zones, currents, drag, wave phase, hazards, and pure queries. |
| `xr-rig-kit` | `n:xr:rig` | `nexusengine/domains/xr/rig` | Track poses and movement, and deliver normalized input to Interaction. |
| `hand-input-adapter-kit` | `n:xr:hand-input-adapter` | `nexusengine/domains/xr/hand-input-adapter` | Normalize desktop, gamepad, touch and simulated input. |
| `webxr-hand-adapter-dsk` | `n:xr:webxr-hand-adapter-dsk` | `nexusengine/domains/xr/webxr-hand-adapter-dsk` | Sample WebXR controllers, joints and haptic requests. |
| `openxr-hand-adapter-dsk` | `n:xr:openxr-hand-adapter-dsk` | `nexusengine/domains/xr/openxr-hand-adapter-dsk` | Normalize located OpenXR poses from a native host. |
