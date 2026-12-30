# Find a domain by job

Start with a result. Open a family for a runnable exercise, or search for an exact address.
The address tells you who owns the work. Use the public import in the README to call it.

[Engine guide](../../README.md) · [Dependencies](dependency-table.md) · [Kit imports](../../generated/API-REFERENCE.md) · [Sequence operations](../../generated/NEXUS-OPERATIONS.json)

| Family | Try this |
| --- | --- |
| [`n:actor`](../../../src/core-domains/actor/README.md) | Keep a player's identity when their character changes pose or respawns. |
| [`n:agent`](../../../src/core-domains/agent/README.md) | Pause a worker until its child reports a result, then resume the same decision. |
| [`n:asset`](../../../src/core-domains/asset/README.md) | Let two scene elements request one shared asset while it is still loading. |
| [`n:authoring`](../../../src/core-domains/authoring/README.md) | Preserve authored shading when an editable mesh leaves a project and returns. |
| [`n:build`](../../../src/core-domains/build/README.md) | Decide whether a dependency can be resolved again for a later build. |
| [`n:camel`](../../../src/core-domains/camel/README.md) | Check an experimental Camel workflow against the installed engine APIs before choosing a deployment host. |
| [`n:camera`](../../../src/core-domains/camera/README.md) | Fit two eye views into a surface with an odd width without dropping a column. |
| [`n:composition`](../../../src/core-domains/composition/README.md) | Find what a post needs before it can be placed in a scene. |
| [`n:compute`](../../../src/core-domains/compute/README.md) | Calculate updated transforms before culling the visible instances for a frame. |
| [`n:diagnostics`](../../../src/core-domains/diagnostics/README.md) | Find out whether an interrupted collection task counted an extra item. |
| [`n:harness`](../../../src/core-domains/harness/README.md) | Route a request for context to an available implementation and respect the caller's permission. |
| [`n:host`](../../../src/core-domains/host/README.md) | Share a buffer between a compute writer and a render reader, then release it safely. |
| [`n:inference`](../../../src/core-domains/inference/README.md) | Route concurrent model requests without assigning more work than the available instances can accept. |
| [`n:interaction`](../../../src/core-domains/interaction/README.md) | Choose a nearby target while leaving completed or lost targets alone. |
| [`n:lighting`](../../../src/core-domains/lighting/README.md) | Distinguish an unlit surface from one whose light is blocked by a shadow. |
| [`n:material`](../../../src/core-domains/material/README.md) | Reuse a terrain material at distance with fewer texture samples. |
| [`n:mcp`](../../../src/core-domains/mcp/README.md) | Expose a tool with a typed argument and a separate authorization check. |
| [`n:network`](../../../src/core-domains/network/README.md) | Align an event from another peer with the local simulation clock. |
| [`n:object`](../../../src/core-domains/object/README.md) | Place a crate while keeping its source reusable at another location. |
| [`n:physics`](../../../src/core-domains/physics/README.md) | Check whether a hand can reach an object before hitting an obstruction. |
| [`n:policy`](../../../src/core-domains/policy/README.md) | Keep the decision to allow a change separate from the operation that performs it. |
| [`n:presentation`](../../../src/core-domains/presentation/README.md) | Keep a widescreen scene legible inside a square output without stretching it. |
| [`n:render`](../../../src/core-domains/render/README.md) | Describe a render surface once and reuse its identity across a window and viewport. |
| [`n:runtime`](../../../src/core-domains/runtime/README.md) | Start a simulation clock before choosing a renderer or input device. |
| [`n:simulation`](../../../src/core-domains/simulation/README.md) | Pay once to open a mill, then let one production cycle update its account. |
| [`n:spatial`](../../../src/core-domains/spatial/README.md) | Arrange three cards around the centre of a changing viewport. |
| [`n:world`](../../../src/core-domains/world/README.md) | Find a route between two generated regions and retry the request safely. |
| [`n:xr`](../../../src/core-domains/xr/README.md) | Prevent an unintended door activation when a controller reconnects with its button held. |

## Look up an address

From the checkout root run `node examples/guide/domain.mjs n:simulation:economy:accounts`.
Pass a Kit ID as a second argument to inspect that export and its registered ports.
Inspection does not install the Kit or exercise a device. For a runnable example follow the family link.

### Actor

| Domain | Responsibility |
| --- | --- |
| [`n:actor:creature`](../../../src/core-domains/actor/creature/README.md) | Own neutral creature embodiment definitions and references. |
| [`n:actor:character`](../../../src/core-domains/actor/character/README.md) | Own active embodied character identity and neutral runtime bindings. |
| [`n:actor:player`](../../../src/core-domains/actor/player/README.md) | Own neutral player identity, possession, control authority, and spawn generations. |

### Agent

| Domain | Responsibility |
| --- | --- |
| [`n:agent:worker`](../../../src/core-domains/agent/worker/README.md) | Own portable worker identity, bounded assignments and result references. |
| [`n:agent:graph`](../../../src/core-domains/agent/graph/README.md) | Own bounded typed agent-work topology and revisioned atomic graph operations. |
| [`n:agent:goal`](../../../src/core-domains/agent/goal/README.md) | Own outcome meaning, conditional checks and revision-linked verification over Agent graphs. |
| [`n:agent:decision`](../../../src/core-domains/agent/decision/README.md) | Own typed judgments, classification questions and evidence-bound proposal selections. |
| [`n:agent:loop`](../../../src/core-domains/agent/loop/README.md) | Own portable agent-loop composition contracts. |
| [`n:agent:loop:step`](../../../src/core-domains/agent/loop/step/README.md) | Own step envelopes and immutable outcome transitions. |
| [`n:agent:loop:control`](../../../src/core-domains/agent/loop/control/README.md) | Own per-loop lifecycle and continuation. |
| [`n:agent:loop:coordination`](../../../src/core-domains/agent/loop/coordination/README.md) | Own parent-child relationships and join outcomes. |

### Authoring

| Domain | Responsibility |
| --- | --- |
| [`n:authoring:code`](../../../src/core-domains/authoring/code/README.md) | Own editable code documents and revision-bound language intelligence contracts. |
| [`n:authoring:code:intelligence`](../../../src/core-domains/authoring/code/README.md#domain-authoring-code-intelligence) | Own revision-bound language service requests. |
| [`n:authoring:design`](../../../src/core-domains/authoring/design/README.md) | Define layout, intent and reusable scene structures using existing native Authoring operations. |
| [`n:authoring:art`](../../../src/core-domains/authoring/art/README.md) | Select modeling approaches and review editable visual assets using existing native Authoring operations. |
| [`n:authoring:interaction`](../../../src/core-domains/authoring/interaction/README.md) | Define interaction behavior and scenario acceptance using existing native Authoring operations. |
| [`n:authoring:craft`](../../../src/core-domains/authoring/craft/README.md) | Coordinate discipline quality and targeted revision directions using existing native Authoring operations. |
| [`n:authoring:agent`](../../../src/core-domains/authoring/agent/README.md) | Provide evidence-driven Authoring guidance to goal-bound Workers. |
| [`n:authoring:create`](../../../src/core-domains/authoring/create/README.md) | Own canonical create operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:importing`](../../../src/core-domains/authoring/importing/README.md) | Own canonical importing operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:persistence`](../../../src/core-domains/authoring/persistence/README.md) | Own canonical persistence operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:publishing:export`](../../../src/core-domains/authoring/publishing/export/README.md) | Own canonical publishing export operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:validation`](../../../src/core-domains/authoring/validation/README.md) | Own canonical validation operations, default providers, diagnostics and source-safe lifecycle. |
| [`n:authoring:modifier`](../../../src/core-domains/authoring/modifier/README.md) | Own modifier authoring contracts and operations. |
| [`n:authoring:publishing`](../../../src/core-domains/authoring/publishing/README.md) | Own publishing authoring contracts and operations. |
| [`n:authoring:sequence`](../../../src/core-domains/authoring/sequence/README.md) | Own sequence authoring contracts and operations. |
| [`n:authoring:domain-composition`](../../../src/core-domains/authoring/domain-composition/README.md) | Own domain-composition authoring contracts and operations. |
| [`n:authoring:assembly`](../../../src/core-domains/authoring/assembly/README.md) | Own assembly authoring contracts and operations. |
| [`n:authoring:animation`](../../../src/core-domains/authoring/animation/README.md) | Own animation authoring contracts and operations. |
| [`n:authoring:skin`](../../../src/core-domains/authoring/skin/README.md) | Own skin authoring contracts and operations. |
| [`n:authoring:rig`](../../../src/core-domains/authoring/rig/README.md) | Own rig authoring contracts and operations. |
| [`n:authoring:paint`](../../../src/core-domains/authoring/paint/README.md) | Own paint authoring contracts and operations. |
| [`n:authoring:material`](../../../src/core-domains/authoring/material/README.md) | Own material authoring contracts and operations. |
| [`n:authoring:uv`](../../../src/core-domains/authoring/uv/README.md) | Own uv authoring contracts and operations. |
| [`n:authoring:curve`](../../../src/core-domains/authoring/curve/README.md) | Own curve authoring contracts and operations. |
| [`n:authoring:sculpt`](../../../src/core-domains/authoring/sculpt/README.md) | Own sculpt authoring contracts and operations. |
| [`n:authoring:brush`](../../../src/core-domains/authoring/brush/README.md) | Own brush authoring contracts and operations. |
| [`n:authoring:workspace`](../../../src/core-domains/authoring/workspace/README.md) | Own workspace authoring contracts and operations. |
| [`n:authoring:project`](../../../src/core-domains/authoring/project/README.md) | Own editable project contracts and operations. |
| [`n:authoring:mesh`](../../../src/core-domains/authoring/mesh/README.md) | Own editable mesh contracts and operations. |
| [`n:authoring:editing`](../../../src/core-domains/authoring/editing/README.md) | Own editable editing contracts and operations. |

### Build

| Domain | Responsibility |
| --- | --- |
| [`n:build:source`](../../../src/core-domains/build/source/README.md) | Own read-only project source, immutable dependency identities, content caches, fingerprints, and module graphs. |
| [`n:build:analysis`](../../../src/core-domains/build/analysis/README.md) | Own real syntax, type, effect, and dependency analysis for build inputs. |
| [`n:build:ir`](../../../src/core-domains/build/ir/README.md) | Own serializable Kit IR, Execution IR, validation, and source lineage maps. |
| [`n:build:classification`](../../../src/core-domains/build/classification/README.md) | Own whole-Kit portability, capability resolution, and fallback selection. |
| [`n:build:orchestration`](../../../src/core-domains/build/orchestration/README.md) | Own normalized requests, target sets, deterministic plans, approvals, execution, and receipts. |
| [`n:build:compile`](../../../src/core-domains/build/compile/README.md) | Own deterministic Rust lowering, JavaScript fallback descriptors, runtime ABI, and native link plans. |
| [`n:build:toolchain`](../../../src/core-domains/build/toolchain/README.md) | Own immutable toolchain sources, discovery, approved provisioning, isolated stages, and process execution. |
| [`n:build:target`](../../../src/core-domains/build/target/README.md) | Own target registration and target-specific build providers. |
| [`n:build:artifact`](../../../src/core-domains/build/artifact/README.md) | Own content-addressed artifact caches, manifests, integrity, and external output. |
| [`n:build:proof`](../../../src/core-domains/build/proof/README.md) | Own project immutability, runtime parity, and target validation evidence. |
| [`n:build:target:web-live`](../../../src/core-domains/build/target/web-live/README.md) | Own verified live ESM loading and content-hash browser caching. |
| [`n:build:target:web-static`](../../../src/core-domains/build/target/web-static/README.md) | Own self-contained static Web artifact materialization. |
| [`n:build:target:openxr`](../../../src/core-domains/build/target/openxr/README.md) | Own shared native OpenXR session, input, frame, view, swapchain, and submission contracts. |
| [`n:build:target:android`](../../../src/core-domains/build/target/android/README.md) | Own offline Android application packaging and verified deployment. |
| [`n:build:target:android-xr`](../../../src/core-domains/build/target/android-xr/README.md) | Own Android ARM64 OpenXR host generation, Gradle packaging, and APK validation. |
| [`n:build:target:pcvr`](../../../src/core-domains/build/target/pcvr/README.md) | Own Windows x64 OpenXR host generation, executable packaging, and validation. |
| [`n:build:target:host-native`](../../../src/core-domains/build/target/host-native/README.md) | Own local native and embedded Node contract proof on the build host. |

### Camera

| Domain | Responsibility |
| --- | --- |
| [`n:camera:third-person`](../../../src/core-domains/camera/third-person/README.md) | Own renderer-neutral third-person camera follow descriptors. |

### Compute

| Domain | Responsibility |
| --- | --- |
| [`n:compute:graph`](../../../src/core-domains/compute/graph/README.md) | Own portable compute topology, dependencies, and deterministic plans. |
| [`n:compute:graph:node`](../../../src/core-domains/compute/graph/README.md#domain-compute-graph-node) | Own portable node identity, ports, operations, and requirements. |
| [`n:compute:graph:dependency`](../../../src/core-domains/compute/graph/README.md#domain-compute-graph-dependency) | Own data, control, and barrier dependencies. |
| [`n:compute:graph:plan`](../../../src/core-domains/compute/graph/README.md#domain-compute-graph-plan) | Own deterministic validation, ordering, partitioning, and batching. |
| [`n:compute:resource`](../../../src/core-domains/compute/resource/README.md) | Own portable compute resource requirements, access intent, and receipts. |
| [`n:compute:resource:buffer`](../../../src/core-domains/compute/resource/README.md#domain-compute-resource-buffer) | Own portable compute buffer size, usage, and access semantics. |
| [`n:compute:resource:image`](../../../src/core-domains/compute/resource/README.md#domain-compute-resource-image) | Own portable compute image format, view, and access semantics. |
| [`n:compute:resource:binding`](../../../src/core-domains/compute/resource/README.md#domain-compute-resource-binding) | Own portable compute binding slots, layouts, and sets. |
| [`n:compute:dispatch`](../../../src/core-domains/compute/dispatch/README.md) | Own provider-neutral execution intent, workgroups, submissions, and receipts. |
| [`n:compute:dispatch:workgroup`](../../../src/core-domains/compute/dispatch/README.md#domain-compute-dispatch-workgroup) | Own portable workgroup shape and count semantics. |
| [`n:compute:host`](../../../src/core-domains/compute/host/README.md) | Own compute executor compatibility, deterministic selection, and lifecycle. |
| [`n:compute:host:capability`](../../../src/core-domains/compute/host/README.md#domain-compute-host-capability) | Own compute-specific features, limits, requirements, and profiles. |
| [`n:compute:host:selection`](../../../src/core-domains/compute/host/README.md#domain-compute-host-selection) | Own deterministic compatibility, preferences, and executor selection. |
| [`n:compute:host:lifecycle`](../../../src/core-domains/compute/host/README.md#domain-compute-host-lifecycle) | Own acquisition, readiness, recovery, and release contracts for compute executors. |
| [`n:compute:host:execution`](../../../src/core-domains/compute/host/execution/README.md) | Own execution-family classification and realization of portable compute work. |
| [`n:compute:host:execution:gpu`](../../../src/core-domains/compute/host/execution/gpu/README.md) | Own GPU-class compute execution semantics over Host GPU resources. |
| [`n:compute:host:execution:gpu:vulkan`](../../../src/core-domains/compute/host/execution/gpu/vulkan/README.md) | Own portable Vulkan compute contracts over a Host GPU environment without pretending a browser runtime exists. |
| [`n:compute:host:execution:gpu:opengl`](../../../src/core-domains/compute/host/execution/gpu/opengl/README.md) | Own portable OpenGL compute contracts over a Host GPU environment without pretending a browser runtime exists. |
| [`n:compute:host:execution:cpu`](../../../src/core-domains/compute/host/execution/cpu/README.md) | Own processor-class compute execution and deterministic CPU fallback. |
| [`n:compute:host:execution:cpu:javascript`](../../../src/core-domains/compute/host/execution/cpu/javascript/README.md) | Own JavaScript and Worker execution of portable Compute graphs. |
| [`n:compute:host:execution:cpu:wasm`](../../../src/core-domains/compute/host/execution/cpu/wasm/README.md) | Own WebAssembly compute execution, memory, SIMD, and threading contracts. |
| [`n:compute:host:execution:cpu:native`](../../../src/core-domains/compute/host/execution/cpu/native/README.md) | Own native CPU extension contracts for threads, vector execution, and synchronization. |
| [`n:compute:model`](../../../src/core-domains/compute/model/README.md) | Own model descriptors, registry and capabilities. |

### Harness

| Domain | Responsibility |
| --- | --- |
| [`n:harness:routing`](../../../src/core-domains/harness/routing/README.md) | Resolve model decisions to registered capabilities without executing them. |

### Host

| Domain | Responsibility |
| --- | --- |
| [`n:host:gpu`](../../../src/core-domains/host/gpu/README.md) | Own the shared GPU environment, portable physical-resource identity, device lifecycle, cross-consumer readiness, and recovery used by Compute and Render. |
| [`n:host:gpu:capability`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-capability) | Own backend-neutral GPU features, limits, profiles, and compatibility requirements. |
| [`n:host:gpu:device`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-device) | Own portable logical GPU device identity and the device lifecycle shared by GPU consumers. |
| [`n:host:gpu:device:adapter`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-device-adapter) | Own portable adapter discovery and selection semantics. |
| [`n:host:gpu:device:logical-device`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-device-logical-device) | Own logical-device acquisition, identity, generation, and state. |
| [`n:host:gpu:device:queue`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-device-queue) | Own portable shared-queue submission ordering and completion receipts. |
| [`n:host:gpu:device:lifecycle`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-device-lifecycle) | Own readiness, loss, release, and generation transitions for the shared logical GPU device. |
| [`n:host:gpu:resource`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-resource) | Own portable shared GPU-resource identity, usage, revision, residency, references, and lifetime. |
| [`n:host:gpu:synchronization`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-synchronization) | Own engine-level cross-consumer ownership, readiness, transitions, and completion state for shared GPU resources. |
| [`n:host:gpu:recovery`](../../../src/core-domains/host/gpu/README.md#domain-host-gpu-recovery) | Own shared device-loss records, resource invalidation, and restoration coordination. |

### Inference

| Domain | Responsibility |
| --- | --- |
| [`n:inference:provider`](../../../src/core-domains/inference/provider/README.md) | Own provider identities, deployments, instance admission, selection and failover. |

### Interaction

| Domain | Responsibility |
| --- | --- |
| [`n:interaction:input`](../../../src/core-domains/interaction/input/README.md) | Own semantic input actions, axes, contexts, bindings, dead zones, and adapter contracts. |
| [`n:interaction:assistance-target`](../../../src/core-domains/interaction/assistance-target/README.md) | Own assistance target urgency, attachment, completion, loss, and deterministic selection. |
| [`n:interaction:environmental-affordance`](../../../src/core-domains/interaction/environmental-affordance/README.md) | Own portable affordance proximity and activation state. |
| [`n:interaction:request`](../../../src/core-domains/interaction/request/README.md) | Own portable request queue and fulfillment boundaries. |
| [`n:interaction:request:queue`](../../../src/core-domains/interaction/request/queue/README.md) | Own queued request patience, fulfillment, expiry, and effect descriptors. |
| [`n:interaction:request:fulfillment`](../../../src/core-domains/interaction/request/fulfillment/README.md) | Own spatial request destination, deadline, completion, expiry, and reward state. |
| [`n:interaction:transfer-zone`](../../../src/core-domains/interaction/transfer-zone/README.md) | Own portable transfer-zone acceptance, dwell, capacity, occupancy, and completion state. |

### Network

| Domain | Responsibility |
| --- | --- |
| [`n:network:transport`](../../../src/core-domains/network/transport/README.md) | Own provider-neutral transport capabilities and portable message channels. |
| [`n:network:multiplayer`](../../../src/core-domains/network/multiplayer/README.md) | Own the portable multiplayer protocol boundary and deterministic inbound queue contract. |
| [`n:network:multiplayer:session`](../../../src/core-domains/network/multiplayer/session/README.md) | Own match identity, peer readiness, and connection phases. |
| [`n:network:multiplayer:authority`](../../../src/core-domains/network/multiplayer/authority/README.md) | Own host and client roles plus state ownership declarations. |
| [`n:network:multiplayer:tick-sync`](../../../src/core-domains/network/multiplayer/tick-sync/README.md) | Own deterministic RTT, clock-offset, drift, and remote-tick mapping records. |
| [`n:network:multiplayer:replication`](../../../src/core-domains/network/multiplayer/replication/README.md) | Own sequence numbers, acknowledgements, input frames, and snapshot envelopes. |

### Object

| Domain | Responsibility |
| --- | --- |
| [`n:object:shape`](../../../src/core-domains/object/shape/README.md) | Own source and derived geometric shapes, provider jobs, qualification, and fallback. |
| [`n:object:fidelity`](../../../src/core-domains/object/fidelity/README.md) | Own valid object forms, fidelity packages, readiness, and contextual adaptation. |
| [`n:object:vegetation`](../../../src/core-domains/object/vegetation/README.md) | Own rooted plant species, instances, lifecycle, and deterministic variation. |
| [`n:object:vegetation:tree`](../../../src/core-domains/object/vegetation/tree-domain/README.md) | Own deterministic tree structure, canopy, growth, and fidelity descriptors. |
| [`n:object:vegetation:foliage`](../../../src/core-domains/object/vegetation/foliage-domain/README.md) | Own deterministic foliage structure and descriptors. |
| [`n:object:vegetation:ecology`](../../../src/core-domains/object/vegetation/ecology-domain/README.md) | Own deterministic vegetation suitability scoring and species selection. |
| [`n:object:placement`](../../../src/core-domains/object/placement/README.md) | Own deterministic placement transforms, grounding, alignment, fit, and validation receipts. |

### Physics

| Domain | Responsibility |
| --- | --- |
| [`n:physics:diagnostics`](../../../src/core-domains/physics/diagnostics/README.md) | Report bounded evidence without feeding telemetry into solver state. |
| [`n:physics:provider`](../../../src/core-domains/physics/provider/README.md) | Discover and select host providers and recover compatible checkpoints. |
| [`n:physics:articulation`](../../../src/core-domains/physics/articulation/README.md) | Resolve rig ownership, projected joint controls and inverse dynamics. |
| [`n:physics:recovery`](../../../src/core-domains/physics/recovery/README.md) | Isolate invalid frames and apply approved recovery with stable identity. |
| [`n:physics:determinism`](../../../src/core-domains/physics/determinism/README.md) | Record deterministic inputs, compare replay and restore participating owners. |
| [`n:physics:execution`](../../../src/core-domains/physics/execution/README.md) | Schedule one bounded, ordered set of mixed solver jobs per frame. |
| [`n:physics:integration`](../../../src/core-domains/physics/integration/README.md) | Bind World and Simulation inputs and publish committed Physics frames. |
| [`n:physics:contracts`](../../../src/core-domains/physics/contracts/README.md) | Own portable Physics provider, state, command, event, and query boundary schemas. |
| [`n:physics:lifecycle`](../../../src/core-domains/physics/lifecycle/README.md) | Own deterministic installation, startup, stepping, shutdown, reset, and snapshot orchestration contracts. |
| [`n:physics:body`](../../../src/core-domains/physics/body/README.md) | Own portable provider-neutral body identity, state, mass properties, sleep state, lifecycle, and exact-once registry mutations. |
| [`n:physics:shape`](../../../src/core-domains/physics/shape/README.md) | Own portable provider-neutral collision-shape identity, geometry descriptors, validation, and exact-once registration. |
| [`n:physics:material`](../../../src/core-domains/physics/material/README.md) | Own portable physical material identity, coefficients, surface classification, and deterministic pair-combine policy. |
| [`n:physics:collider`](../../../src/core-domains/physics/collider/README.md) | Own portable collider identity, attachment, filtering, sensor semantics, lifecycle, and exact-once records. |
| [`n:physics:detection`](../../../src/core-domains/physics/detection/README.md) | Own provider-neutral broad-phase and narrow-phase collision classification without contact or solver behavior. |
| [`n:physics:contact`](../../../src/core-domains/physics/contact/README.md) | Contact witnesses, manifold orientation and deterministic contact or sensor transitions. |
| [`n:physics:solver`](../../../src/core-domains/physics/solver/README.md) | Bounded time stepping and coupled linear and angular impulse resolution. |
| [`n:physics:queries`](../../../src/core-domains/physics/queries/README.md) | Deterministic spatial queries over collider poses. |
| [`n:physics:surfaces`](../../../src/core-domains/physics/surfaces/README.md) | Surface interaction and fluid response. |
| [`n:physics:constraints`](../../../src/core-domains/physics/constraints/README.md) | Own portable constraint descriptors, exact records, lifecycle status, revisions, and break policy semantics. |
| [`n:physics:world`](../../../src/core-domains/physics/world/README.md) | Own portable solver-facing Physics world records, physical fields, Physics time scales, and physical simulation regions. |

### Presentation

| Domain | Responsibility |
| --- | --- |
| [`n:presentation:output`](../../../src/core-domains/presentation/output/README.md) | Own surface, safe-area, viewport, aspect, bar, and render-resolution policy. |
| [`n:presentation:animation`](../../../src/core-domains/presentation/animation/README.md) | Own animation, pose, blend, rig, and timeline descriptors. |
| [`n:presentation:audio`](../../../src/core-domains/presentation/audio/README.md) | Own audio cue, music, ambience, mix, volume, and spatial audio descriptors. |
| [`n:presentation:ui`](../../../src/core-domains/presentation/ui/README.md) | Own renderer-neutral HUD, menu, prompt, notification, focus, selection, accessibility, and scale descriptors. |
| [`n:presentation:speech`](../../../src/core-domains/presentation/speech/README.md) | Own provider-neutral speech requests, voices, utterance lifecycle, and synthesis result contracts. |
| [`n:presentation:capture`](../../../src/core-domains/presentation/capture/README.md) | Own observation requests, view sets, framing, capture jobs, progress, and result contracts. |
| [`n:presentation:sky`](../../../src/core-domains/presentation/sky/README.md) | Own generic sky, atmosphere, cloud, horizon, and celestial descriptors. |

### Render

| Domain | Responsibility |
| --- | --- |
| [`n:render:contracts`](../../../src/core-domains/render/contracts/README.md) | Own portable Render provider, resource, frame, resolved-pass, shader-interface, and event boundary schemas. |
| [`n:render:lifecycle`](../../../src/core-domains/render/lifecycle/README.md) | Own provider-neutral Render composition installation, startup, shutdown, reset, snapshot, and recovery state. |
| [`n:render:device`](../../../src/core-domains/render/device/README.md) | Own portable Render device contracts, capability negotiation, semantic accounting, lifecycle, loss, and diagnostics. |
| [`n:render:surface`](../../../src/core-domains/render/surface/README.md) | Own portable output-surface descriptors, logical regions, format choices, and deterministic transition intents. |
| [`n:render:resource`](../../../src/core-domains/render/resource/README.md) | Own portable Render execution-resource identity, references, semantic residency, accounting, operation receipts, and lifecycle state. |
| [`n:render:buffer`](../../../src/core-domains/render/buffer/README.md) | Own portable logical Buffer descriptors, explicit layouts, semantic typed views, and bounded provider update receipts. |
| [`n:render:texture`](../../../src/core-domains/render/texture/README.md) | Own portable logical Texture descriptors, typed views, formats, mip plans, streaming records, and proven subresource residency. |
| [`n:render:shader`](../../../src/core-domains/render/shader/README.md) | Own provider-neutral Shader source lineage, module and program composition, variants, compile state, reflection observations, and semantic cache links. |
| [`n:render:geometry`](../../../src/core-domains/render/geometry/README.md) | Indexed triangle data, layout validation and deformation inputs. |
| [`n:render:lighting`](../../../src/core-domains/render/lighting/README.md) | Evaluate material lighting, light sets and shadow visibility. |
| [`n:render:frame`](../../../src/core-domains/render/frame/README.md) | Sequence frame submission and device recovery. |
| [`n:render:scene`](../../../src/core-domains/render/scene/README.md) | Order scene instances and build draw batches. |
| [`n:render:animation`](../../../src/core-domains/render/animation/README.md) | Skin and deform indexed geometry. |
| [`n:render:effects`](../../../src/core-domains/render/effects/README.md) | Prepare effect samples and graph passes. |
| [`n:render:bridge`](../../../src/core-domains/render/bridge/README.md) | Own published world and view projections. |
| [`n:render:capture`](../../../src/core-domains/render/capture/README.md) | Own portable RGBA frame extraction. |
| [`n:render:diagnostics`](../../../src/core-domains/render/diagnostics/README.md) | Own observed rendering metrics. |
| [`n:render:postprocess`](../../../src/core-domains/render/postprocess/README.md) | Own portable image processing. |
| [`n:render:provider`](../../../src/core-domains/render/provider/README.md) | Own render backend admission and selection. |
| [`n:render:xr`](../../../src/core-domains/render/xr/README.md) | Own portable XR frame and swapchain contracts. |
| [`n:render:visibility`](../../../src/core-domains/render/visibility/README.md) | Determine multi-view visibility and detail. |
| [`n:render:pipeline`](../../../src/core-domains/render/pipeline/README.md) | Validate rendering state and order attachment execution. |
| [`n:render:batch`](../../../src/core-domains/render/batch/README.md) | Own portable rendering batch state and validation. |
| [`n:render:execution`](../../../src/core-domains/render/README.md#domain-render-execution) | Own realization-family semantics for portable Render work. |
| [`n:render:execution:gpu`](../../../src/core-domains/render/README.md#domain-render-execution-gpu) | Own semantics common to GPU-class rendering over Host GPU resources. |

### Runtime

| Domain | Responsibility |
| --- | --- |
| [`n:runtime:realtime`](../../../src/core-domains/runtime/realtime/README.md) | Own event delivery, targeted subscriptions, resource and query surfaces, and deterministic tick ordering. |
| [`n:runtime:data`](../../../src/core-domains/runtime/data/README.md) | Own schemas, snapshots, selectors, migrations, deterministic random streams, and portable data envelopes. |
| [`n:runtime:transaction`](../../../src/core-domains/runtime/transaction/README.md) | Own portable repeat-safe operation and transaction receipts. |
| [`n:runtime:persistence`](../../../src/core-domains/runtime/persistence/README.md) | Own save/load targets, save slots, recovery records, and adapter contracts. |
| [`n:runtime:sequence`](../../../src/core-domains/runtime/sequence/README.md) | Coordinate optional typed operations, nested flow and reproducible execution. |
| [`n:runtime:startup`](../../../src/core-domains/runtime/startup/README.md) | Own launch truth, preparation facts, continuation choice, structured failure, and readiness receipts. |
| [`n:runtime:schedule`](../../../src/core-domains/runtime/schedule/README.md) | Own deterministic elapsed-time schedules and occurrence records. |
| [`n:runtime:data:observation`](../../../src/core-domains/runtime/data/observation/README.md) | Own bounded portable committed observation history and provenance. |

### Simulation

| Domain | Responsibility |
| --- | --- |
| [`n:simulation:physics`](../../../src/core-domains/simulation/physics/README.md) | Adapt legacy simulation descriptors and queries to validated Physics providers. |
| [`n:simulation:physics:articulated`](../../../src/core-domains/simulation/physics/articulated-dynamics-domain/README.md) | Own articulated body topology, joint dynamics inputs, and backend-neutral articulation state. |
| [`n:simulation:motion`](../../../src/core-domains/simulation/motion/README.md) | Own intent-to-motion descriptors, movement modes, trajectories, velocity state, movement policies, and deterministic pose solving. |
| [`n:simulation:motion:articulated`](../../../src/core-domains/simulation/motion/articulated-motion-domain/README.md) | Own target poses, joint limits, articulation motion plans, and drive requests. |
| [`n:simulation:particles`](../../../src/core-domains/simulation/particles/README.md) | Own portable particle state, emission, fixed ticks and nested activation. |
| [`n:simulation:motion:locomotion`](../../../src/core-domains/simulation/motion/locomotion/README.md) | Own deterministic action-to-motion intent and locomotion frame calculation. |
| [`n:simulation:motion:vehicle`](../../../src/core-domains/simulation/motion/vehicle/README.md) | Own deterministic vehicle movement, boost, bounds, and impact frames. |
| [`n:simulation:physics:world-contact`](../../../src/core-domains/simulation/physics/world-contact/README.md) | Own portable world-contact resolution and correction records. |
| [`n:simulation:recovery`](../../../src/core-domains/simulation/recovery/README.md) | Own portable subject recovery records and deterministic recovery state. |
| [`n:simulation:recovery:soft-respawn`](../../../src/core-domains/simulation/recovery/soft-respawn/README.md) | Own exact-once portable subject recovery records. |
| [`n:simulation:economy`](../../../src/core-domains/simulation/economy/README.md) | Own portable economic account and cargo state primitives. |
| [`n:simulation:economy:accounts`](../../../src/core-domains/simulation/economy/accounts/README.md) | Own finite account balances and economy transaction records. |
| [`n:simulation:economy:cargo`](../../../src/core-domains/simulation/economy/cargo/README.md) | Own portable cargo inventory, carrying, condition, deposits, and quota state. |
| [`n:simulation:operations`](../../../src/core-domains/simulation/operations/README.md) | Own portable facility, occupant, and transport operation primitives. |
| [`n:simulation:operations:facility`](../../../src/core-domains/simulation/operations/facility/README.md) | Own deterministic facility capacity, condition, status, cycles, and operation receipts. |
| [`n:simulation:operations:occupant-flow`](../../../src/core-domains/simulation/operations/occupant-flow/README.md) | Own deterministic occupant spawning, patience, service, and abandonment state. |
| [`n:simulation:operations:transport-route`](../../../src/core-domains/simulation/operations/transport-route/README.md) | Own deterministic transport stops, carriers, capacity, travel, and arrival receipts. |
| [`n:simulation:hazard-field`](../../../src/core-domains/simulation/hazard-field/README.md) | Own deterministic bounded hazard state, spawning, motion, and collision queries. |
| [`n:simulation:pursuit-pressure`](../../../src/core-domains/simulation/pursuit-pressure/README.md) | Own coherent pursuit distance, warning bands, caught state, recovery, and transition history. |
| [`n:simulation:progression`](../../../src/core-domains/simulation/progression/README.md) | Own portable progression capability and lifecycle ownership boundaries. |
| [`n:simulation:progression:lifecycle`](../../../src/core-domains/simulation/progression/lifecycle/README.md) | Own prerequisite-gated lifecycle timing, completion, and portable effect descriptors. |

### Spatial

| Domain | Responsibility |
| --- | --- |
| [`n:spatial:scale`](../../../src/core-domains/spatial/scale/README.md) | Own subject scale, scale anchors, proximity bands, and deterministic scale queries. |
| [`n:spatial:noise`](../../../src/core-domains/spatial/noise/README.md) | Seeded lattice, simplex and cellular noise. |
| [`n:spatial:fractal`](../../../src/core-domains/spatial/fractal/README.md) | Weighted multiscale scalar compositions. |
| [`n:spatial:distance`](../../../src/core-domains/spatial/distance/README.md) | Classified distance primitives and constructive operations. |
| [`n:spatial:distortion`](../../../src/core-domains/spatial/distortion/README.md) | Coordinate mappings and domain deformation. |
| [`n:spatial:field`](../../../src/core-domains/spatial/field/README.md) | Scalar and vector fields and differential operators. |
| [`n:spatial:sampling`](../../../src/core-domains/spatial/sampling/README.md) | Bounded point, grid, volume and stream sampling. |
| [`n:spatial:layout`](../../../src/core-domains/spatial/layout/README.md) | Own optional layout descriptions and deterministic placement of existing items in screen or world coordinate spaces. |

### World

| Domain | Responsibility |
| --- | --- |
| [`n:world:scene`](../../../src/core-domains/world/scene/README.md) | Own host-neutral scene identity, lifecycle, transition, binding descriptors, and scene snapshots. |
| [`n:world:weather`](../../../src/core-domains/world/weather/README.md) | Own weather conditions, tendencies, regions, layers, sampling, and deterministic evolution. |
| [`n:world:foundation`](../../../src/core-domains/world/world-foundation-domain/README.md) | Own deterministic foundation contributions, composition, sampling, and cell resolution. |
| [`n:world:feature`](../../../src/core-domains/world/world-feature-domain/README.md) | Own semantic world feature definitions, registries, lifecycle, queries, and composition. |
| [`n:world:feature:landform`](../../../src/core-domains/world/world-feature-domain/landform-feature-domain/README.md) | Own semantic elevation and landform feature descriptors. |
| [`n:world:feature:hydrology`](../../../src/core-domains/world/world-feature-domain/hydrology-feature-domain/README.md) | Own semantic watershed, water path, water body, and wetland feature descriptors. |
| [`n:world:feature:ecology`](../../../src/core-domains/world/world-feature-domain/ecology-feature-domain/README.md) | Own semantic biome, habitat, vegetation-region, and ecotone feature descriptors. |
| [`n:world:feature:settlement`](../../../src/core-domains/world/world-feature-domain/settlement-feature-domain/README.md) | Own semantic settlement, route, structure, and infrastructure feature descriptors. |
| [`n:world:feature:atmosphere`](../../../src/core-domains/world/world-feature-domain/atmosphere-feature-domain/README.md) | Own semantic cloud, fog, wind, thermal, precipitation, and visibility feature descriptors. |
| [`n:world:navigation`](../../../src/core-domains/world/navigation/README.md) | Own renderer-neutral navigation graphs, path queries, route fields, and landmark guidance. |
| [`n:world:navigation:navmesh`](../../../src/core-domains/world/navigation/navmesh/README.md) | Own deterministic 2D navigation cells, portals, and 3D waypoint graphs derived from walkability. |
| [`n:world:navigation:pathfinding`](../../../src/core-domains/world/navigation/pathfinding/README.md) | Own deterministic path requests, A* resolution, results, and graph adapters. |
| [`n:world:navigation:route-field`](../../../src/core-domains/world/navigation/route-field/README.md) | Own generic route marker and corridor descriptors plus deterministic proximity queries. |
| [`n:world:navigation:landmark-guidance`](../../../src/core-domains/world/navigation/landmark-guidance/README.md) | Own reusable landmark discovery, reach, completion, priority, and proximity state. |
| [`n:world:generation`](../../../src/core-domains/world/generation/README.md) | Own seeded regions, terrain-aware placement sites, corridors, connected graphs, and walkability generation. |
| [`n:world:terrain`](../../../src/core-domains/world/terrain/README.md) | Own deterministic terrain layer evaluation, sampling, cell preparation, streaming state, and portable cell evidence. |
| [`n:world:water-surface`](../../../src/core-domains/world/water-surface/README.md) | Own renderer-neutral water zones, currents, drag, depth, wave phase, hazards, and spatial queries. |

### XR

| Domain | Responsibility |
| --- | --- |
| [`n:xr:rig`](../../../src/core-domains/xr/kits/xr-rig-kit/README.md) | Track poses and movement, and deliver normalized input to Interaction. |
| [`n:xr:hand-input-adapter`](../../../src/core-domains/xr/kits/hand-input-adapter-kit/README.md) | Normalize desktop, gamepad, touch and simulated input. |
| [`n:xr:webxr-hand-adapter-dsk`](../../../src/core-domains/xr/kits/webxr-hand-adapter-dsk/README.md) | Sample WebXR controllers, joints and haptic requests. |
| [`n:xr:openxr-hand-adapter-dsk`](../../../src/core-domains/xr/kits/openxr-hand-adapter-dsk/README.md) | Normalize located OpenXR poses from a native host. |

Generated by `npm run core:generate` from the manifests and [maintained exercises](../domain-usage.json).
