# 0.0.5 release matrix reconciliation

## M02 Core Solver, December 15

The [Core review](../../evidence/2026-12-15-m02-core/review.json) covers
91 of 91 Solver actions on `63322b368365db2320aa50613b60b9de3bb6d7f5`.
Three reviewers checked all seven gates on 13 Kits. The two composition
checks used a checked host running the installed Core solver. The same
package passed all documentation and consumer checks. The release policy,
acceptance text, provider requirements and dependency edges are unchanged.

The Solver rollup reports its own completed actions. Its master dependency
on Constraints remains open. M01 retains 213 of 231 actions. Native
cone-twist, spring, limit, motor, drive and automatic breaking still need
separate backend evidence. No native integration or release is approved.
The retirement of an external repository does not transfer those obligations
to Core or waive them.

## Earlier December 15 development review (historical)

The [M01 and M02 review](../../evidence/2026-12-15-m01-m02/review.json) covers 322 actions. M01 has 213 of 231 and M02 has 85 of 91. The native slider passed. Six provider gates and two dependent solver composition gates remain blocked. Their 16 dependent actions are pending. The projected profile passed bounded tests. Verify native cone-twist, spring, limit, motor, drive and per-joint break reactions. Rerun affected composition gates and their documentation and package dependents.

The December 13 inventory below is historical.

## Candidate follow-up, December 13

[2f262169 evidence](../../evidence/2026-12-13-consolidation/candidate.json) supplements the original audit below. The Constraint Solver now accepts fixed, hinge, slider, ball-socket and cone-twist pairs with scalar inertia. Render Visibility supports prepared box tests. All 653 previous entry paths loaded and all 5,608 previous path/name pairs resolved. The 153 smoke checks passed across the original run and the Chromium-configured continuation.

Across The Canopy, Sky Lagoon and The Open Above all pin this candidate on main. The latter two were tested in isolated working copies before adoption. Sky Lagoon passed ten route replays on the APK JavaScript payload and a simulated WebXR flow. The Open Above passed its build controls and browser flight smoke. The active parasail scene still needs direct Physics and Render qualification.

Keep the seven linked direct-proof actions pending until their dependencies and full acceptance evidence are satisfied. The next rendering experiment should isolate WASM raster work using identical camera inputs and a fixed resolution. Smaller visible sets did not demonstrate a speedup. Separately test coupled constraints against the provider and an independent numerical reference. No release promotion, feature removal, hardware certification or main-branch Engine change.

## Original reconciliation

**13 of the 49 pending packages already have public Engine factories for every planned row.** Start with Contacts evidence and Constraints integration. The clearest missing behavior is coupled joint resolution. Avoid regenerating working groups from the old delivery queue.

Audited December 13, 2026 at [Engine 85bac075](https://github.com/LuminaryLabs-Dev/NexusEngine/commit/85bac0757c56c75cb940e504739d5dce29e1dc9e) and [Kits d824620b](https://github.com/LuminaryLabs-Dev/NexusEngine-Kits/commit/d824620b77da9a30e1b7d8dd49304bc172da1d47). The [evidence file](../../evidence/2026-12-13-package-reconciliation/validation.json) lists every matched and unmatched Kit ID, package dependency readiness, gate ID and executed test. Join each package ID to [master rows](master-matrix.jsonl) and follow detailedNodeIds into the [feature matrix](feature-matrix.jsonl). The [checklist](checklist.md) mirrors recorded development completion.

## Scope and decisions

| Primary work | Packages | Pending actions | Decision |
|---|---:|---:|---|
| Review | 11 | 812 | All planned rows mapped. Review behavior and evidence before adding code. |
| Repair | 2 | 175 | Solver and Constraints have concrete implementation limits. |
| Integrate | 13 | 714 | 102 planned rows, one shared contract mapped. Reuse existing services and reconcile 101 unmatched Core rows. |
| Provider | 9 | 350 | 50 external rows, one exact Rapier candidate. Review the other 49 against provider profiles. |
| Gate | 14 | 41 | Seven shared checks and seven domain, consumer or release packages. |
| **Total** | **49** | **2,092** | **293 Kit rows × seven actions plus 41 cross-cutting actions.** |

The first 13 groups account for 141 rows. One shared Physics contract brings the installed Core sample to 142. Together with one Rapier match, 143 of 293 rows have identified implementations or contracts. The 150 unmatched IDs are a review queue, not a count of new Kits to write. The original 40-candidate batch lists all 35 pending source groups in its [delivery plan](delivery/delivery-plan.json). Its other five packages are now recorded complete. Historical dispositions describe the isolated batch. The packet itself was not in either checkout. Recover and diff candidate files before integrating anything.

**Counting rule.** Count a row by parent group and Kit ID. For Core, 132 rows match their expected owner directly. Eight Camera rows resolve under n:camera. Physics Provider reuses the contract in n:physics/contracts. Render Visibility resolves to render-visibility-query-kit while Physics owns visibility-query-kit. Shader Schema appears under both completed Render Contracts and Shader. Preserve both requirements and reconcile the shared owner in candidate review. Three repeated labels make raw name counts misleading.

**What changed since the earlier handoff.** The [December 10 inventory](../../evidence/2026-12-10-nexusengine-spine-reconciliation/kit-source-inventory.json) predates 77 Queries actions. Contact now has 12 installed factories. Camera and Constraints now run in a clean consumer. The solver already supports isotropic angular response, detection callbacks per step and isolated sphere impacts. Full inertia tensors and general multi-body continuous collision remain outside that demonstrated profile. See [joint handling](../../../src/core-domains/physics/solver/joint-row.js), [solver regression](../../../tests/core-domains/core-physics-linear-solver.mjs) and [provider limits](https://github.com/LuminaryLabs-Dev/NexusEngine-Kits/blob/d824620b77da9a30e1b7d8dd49304bc172da1d47/docs/PHYSICS-FIRST-SLICE.md).

**Order.** Eight packages are ready by dependency. Begin Contacts and Constraints, followed by Surfaces. Geometry, Lighting, Pipeline, Camera and shared contract ownership can proceed independently. Solver depends on Contacts and Constraints. Treat the sequence numbers below as lookup keys. Follow the matrix dependencies for execution.

## Physics

| # | Package | Actions | Matched Kits | Work | Observed | Remaining |
|---:|---|---:|---:|---|---|---|
| 1 | Contact | 84 | 12/12 | Review | Pair orientation, manifold persistence and sensor transitions pass contact + solver tests. | Check all 12 against independent contact and sensor lifetimes, provider identity and replay. Repair only reproduced discrepancies. |
| 2 | Solver | 91 | 13/13 | Repair | 12,000 stack ticks, regenerated rows, angular impulses, isolated sphere impact and projected scalar joints pass solver. | Implement or bind coupled fixed, hinge, slider, ball-socket and cone-twist resolution. Explicitly bound full inertia tensors and multi-body continuous collision coverage. |
| 3 | Constraints | 84 | 12/12 | Repair | All 12 installed. Descriptor, registry, break, normalization and public tests pass. Scalar drives and limits work. | Connect coupled rows to the solver. Verify break, detach and provider synchronization through rollback. Reconcile the supported Rapier joint subset. |
| 4 | Articulation | 56 | 0/8 | Integrate | Simulation already owns articulated dynamics and the motion drive adapter. Utility articulation smoke passed. | Map the eight planned APIs onto actual joint trees, limits, drives, state and inverse dynamics. Prove linked bodies and unsupported cases. |
| 5 | Surfaces | 63 | 9/9 | Review | Surface/frame/scene suite exercises terrain, water and immersion. Installed composition requires World. | Confirm query-to-contact parity, mesh seams, surface filters and provider response. Check water and drag against provider limits. |
| 6 | Integration | 49 | 0/7 | Integrate | Simulation world contact and the external Physics runtime adapter already publish bounded body transforms. | Map actor, object, spatial, motion, terrain and world sync into a single committed output. Test body detach, failed ticks and stale writes. |
| 7 | Execution | 56 | 0/8 | Integrate | Physics Step and fixed-step Solver exist. Rapier profile excludes parallel jobs. | Bind command and event buffers to a step. Define job, island, worker, dispatch and barrier ownership. Prove serial parity and cancellation. |
| 8 | Determinism | 56 | 0/8 | Integrate | Lifecycle snapshot, query oracle and repeated solver traces exist. | Unify seed, ordering, math, checkpoint, hash and rollback guarantees. Compare identical input traces across hosts. |
| 9 | Recovery | 35 | 0/5 | Integrate | Lifecycle reset and Simulation soft respawn exist. Rapier fault tests passed. | Wire invalid state, boundaries, contact recovery and receipts through complete checkpoints. Keep gameplay respawn policy in Simulation. |
| 10 | Provider | 42 | 1/6 | Integrate | Physics Contracts owns physics-provider-contract-kit. Provider smoke and staged Rapier replacement passed. | Reuse that contract. Resolve registry, selection, health, capability and fallback. Test replacement at an advanced tick without partial state. |
| 11 | Diagnostics | 56 | 0/8 | Integrate | General Diagnostics and portable physics descriptors exist. | Expose the eight required capability, body, contact, query, step, timing, debug and error reports with bounded retention. |

## Rendering

| # | Package | Actions | Matched Kits | Work | Observed | Remaining |
|---:|---|---:|---:|---|---|---|
| 12 | Geometry | 63 | 9/9 | Review | Indexed mesh and deformation tests pass. Software WebGL2 rendered a triangle. | Check all nine uploads, invalid geometry and disposal under real provider resource pressure. |
| 13 | Lighting | 84 | 12/12 | Review | Lighting evaluation and shadow sampling pass render execution. Software readback passed. | Prove light and shadow behavior on the target backends, including unsupported features and disposal. |
| 14 | Pipeline | 112 | 16/16 | Review | Pipeline operations installed and render execution passed. WebGL2 produced the expected pixel. | Exercise binding, pass ordering, depth, blending and invalidation under a concrete backend. |
| 15 | Frame | 84 | 12/12 | Review | Loss, stale fence and recovery scenarios pass the surface/frame/scene suite. | Verify hardware submission, pacing, resize, fence ownership and recovery under failure. |
| 16 | Scene | 77 | 11/11 | Review | Ordered draws, moves and removals pass the scene suite. | Verify batch restoration, transform propagation and disposal with visibility and streamed assets. |
| 17 | Visibility | 63 | 9/9 | Review | Render Motion exercises visibility. The public Render factory is render-visibility-query-kit. | Record the Render mapping separately from the Physics visibility query. Verify cache invalidation and stereo decisions against real scenes. |
| 18 | Camera | 56 | 8/8 | Review | All eight factories resolve under n:camera. Stereo frame tests pass. | Accept the existing Camera owner or document a migration. Check reprojection and multiview through the provider. |
| 19 | Animation | 56 | 8/8 | Review | Motion tests exercise animation through installed Engine APIs. | Validate interruption, blend and pose lifetimes with real assets and a rendered consumer. Keep additional game features outside this audit. |
| 20 | Effects | 70 | 10/10 | Review | Render Motion uses the Effects composition. | Check deterministic bursts, expiration, visibility, resource budgets and backend behavior under repeated resets. |
| 21 | Postprocess | 77 | 0/11 | Integrate | Pipeline, shader and frame operations exist. No dedicated group matched. | Reconcile graph, tone/color, occlusion, reflection, blur, depth, upscale, anti-aliasing and debug passes. Define backend fallbacks before implementing. |
| 22 | Bridge | 70 | 0/10 | Integrate | Scene, Camera, Material and World paths compose in tests. | Map the ten presentation and content bridges to authoritative descriptors. Verify transform interpolation, removal and a single simulation step. |
| 23 | Provider | 49 | 0/7 | Integrate | Render Contracts owns render-provider-contract-kit. GPU host and mock fixtures pass. | Cover selection, version, integrity, capability, health and fallback with actual backend registration and replacement. |
| 24 | Capture | 42 | 0/6 | Integrate | Presentation capture smoke and software pixel readback passed. | Reuse capture intent. Bind frame, screenshot, video and multiview readback with integrity, disposal and error handling. |
| 25 | XR | 49 | 0/7 | Integrate | Build ships OpenXR runtime, input and renderer sources. Camera provides stereo views. | Connect device, views, swapchains, pacing, compositor and multiview to the provider. Handle unsupported foveation explicitly. |
| 26 | Diagnostics | 77 | 0/11 | Integrate | Frame timing, budget and generic diagnostic descriptors exist. | Bind all eleven report paths to real device, memory, pipeline, shader, timing and error data. Verify timing availability and cleanup. |

## External providers

| # | Package | Actions | Matched Kits | Work | Observed | Remaining |
|---:|---|---:|---:|---|---|---|
| 27 | Reference | 28 | 0/4 | Provider | Core contact, Solver and Queries can supply reference operations. | Compose a reference world with collision, solver and queries. Demonstrate replay, restart and explicit failure through an independent installation. |
| 28 | Rapier | 35 | 1/5 | Provider | One exact candidate. Twelve runtime tests, 100 resets and a 60-tick staged handover passed. | Map collision, solver, query and debug responsibilities to the existing provider. Resolve unsupported drives, limits and filtering or declare the supported contract. Prove clean installation. |
| 29 | PhysX | 35 | 0/5 | Provider | No exact provider entries or executable proof in either checkout. | Recover the candidate and verify SDK binding, resource ownership, collision, solver, queries, debug and restart on a supported host. |
| 30 | Headless | 35 | 0/5 | Provider | Legacy raster-frame provider is adjacent. SwiftShader readback exercises a different path. | Map device-independent resources, shader policy and frame generation to reproducible golden output. |
| 31 | WebGL2 | 49 | 0/7 | Provider | Core test executes WebGL2 through Chromium SwiftShader. | Package or map all seven backend roles. Test real GPU output, resource loss, resize, shader failure and recovery. |
| 32 | Three.js | 49 | 0/7 | Provider | Legacy three-physics-view-kit provides a bounded consumer view. | Map scene, resources, material, camera, lighting, effects and frame submission. Verify Three peer compatibility and cleanup. |
| 33 | OpenXR | 49 | 0/7 | Provider | Build OpenXR native source exists. A hand adapter does not establish rendering support. | Bind the seven backend roles to a real runtime. Verify both eyes, lifecycle, swapchain failures and restoration. |
| 34 | Android XR | 35 | 0/5 | Provider | Build has an Android XR target. Previous game APKs only demonstrate separate packaging work. | Prove the five backend roles on physical devices, including Android lifecycle, compositor and resource recreation. |
| 35 | PCVR | 35 | 0/5 | Provider | OpenXR is the shared starting point. No PCVR backend proof located. | Bind desktop runtime, graphics surface, resources, compositor and frame loop. Test headset restart and disconnect. |

## Shared qualification and release

| # | Package | Actions | Matched Kits | Work | Observed | Remaining |
|---:|---|---:|---:|---|---|---|
| 36 | Contract and ownership | 1 | — | Gate | Catalog and ownership tests pass. Duplicate labels remain. | Review canonical owner and capability tokens for all 461 rows, especially the three repeated Kit names and the Camera owner. |
| 37 | Implementation | 1 | — | Gate | Core manifest parity passed across 536 catalog entries. | Map each unmatched responsibility to retained code, an approved merge or a supported rejection. Verify behavior and private boundaries. |
| 38 | Lifecycle | 1 | — | Gate | 142 matched Core APIs restored their own initial snapshots. | Test mutation, duplicate install, instance isolation, reset, malformed snapshots, resource cleanup and restart per retained Kit. |
| 39 | Direct proof | 1 | — | Gate | Focused suites passed. Coverage varies by operation. | Attach independent positive, negative and boundary evidence to each detailed action before promotion. |
| 40 | Composition and providers | 1 | — | Gate | 310-Kit install, Queries composition and bounded provider trials passed. | Exercise dependencies, conflicts, repeated application, MCP discovery and recovery across selected providers. |
| 41 | Documentation and exports | 1 | — | Gate | Public factory sweep passed for matched rows. | Reconcile names, ownership, README, API, MCP, catalogs, migration notes and packaged guide at the candidate revision. |
| 42 | Release integrity | 1 | — | Gate | Clean package and two provider installations used one identical Engine tarball. | Repeat on the frozen candidate with dependency, history, sanitizer, review and artifact checks. |
| 43 | Physics domain | 4 | — | Gate | Public contract, contact, surface, solver and query tests pass within the measured scope. | Close remaining Physics groups, resolve Simulation overlap, then demonstrate reference and concrete provider parity and failure behavior. |
| 44 | Render domain | 4 | — | Gate | Camera, motion, frame and software-rendered output passed. | Close remaining Render groups. Demonstrate headless and physical provider output, resize, loss and recovery across required targets. |
| 45 | Existing domain integration | 3 | — | Gate | Boundary, owner-route and composed installation checks passed. | Verify Runtime scheduling, World, Spatial, Object, Motion, Presentation and MCP data flow. Prove one writer and rollback per mutable state. |
| 46 | The Open Above | 3 | — | Gate | Earlier staged Queries proof at 467fcf2. The game revision alone does not pin the audited candidate. | Install exact Engine and provider revisions, demonstrate physical interaction and visible rendering, then capture restart, disconnected MCP and console evidence. |
| 47 | Version freeze and continuation | 4 | — | Gate | Mutable branch, package metadata 0.0.5, no candidate selected. | Refresh artifacts, validate exact SHA, obtain separate integration and publication approvals, then verify Git and CDN imports. |
| 48 | Final completion | 13 | — | Gate | Thirteen final requirements remain pending. | Evaluate every final requirement after consumer rebuilds, including release identity and continuing main development. Preserve approval boundaries. |
| 49 | Open Above main validation | 3 | — | Gate | Separate from the staged Queries fixture. | Resolve main to an exact lockfile SHA and run the complete fresh installation, build, replay, disconnection, Playwright and Human View loop twice. Repeat when the SHA changes. |

## Reproduction and evidence limits

1. At the pinned revisions, use clean full checkouts, Node 24.24.0 and the locked Engine install. Run the master generator with `--check`, release inventory, boundary and manifest parity checks. The audit covered 3,343 detailed records and verified the 2,092 pending action IDs form a complete, disjoint partition. It did not independently qualify each action.
2. Compare pending C rows to the Core catalog and external registry. Check named modules, mapped owners and the remaining exact IDs across tracked source and manifests. The external registry has one exact match. The legacy runtime adapter, Three view, capture paths and native Build sources are reuse leads. Their names alone cannot establish backend coverage.
3. Run `node scripts/validate-clean-consumer.mjs` with NEXUSENGINE_VALIDATION_EVIDENCE pointing to a new directory outside both checkouts. All 11 installed fixtures passed. In the installed app import each mapped catalog source.publicSubpath under nexusengine, call source.exportName with defaults, check the returned ID and install method. Compose the domains below with createEngine. For each apiName load its initial getSnapshot result and compare the next snapshot for deep equality. All 142 passed. Omitting Physics World rejected ground-contact-kit as expected.
4. Composition order was Physics Contracts, Lifecycle, World, Body, Constraints, Shape, Material, Collider, Detection, Queries, Contact, Solver, Surfaces, then Render Contracts, Lifecycle, Device, Surface, Resource, Buffer, Geometry, Texture, Shader, Pipeline, Frame, then Material, Render Lighting, Render Batch, Render Scene, Camera Execution, Render Animation, Render Effects and Render Visibility. Use each domain factory with defaults and one Render Batch Kit. This yielded 310 Kit entries.
5. Run each of the 33 listed Node entries separately. Core boundaries passed for 1,906 production modules and parity passed across 536 manifest-backed Kits. The Chromium test used NEXUS_CHROMIUM_EXECUTABLE and NEXUS_TEST_SWIFTSHADER=1. A software-rendered pixel is evidence of graphics execution only.
6. Run `node scripts/validate-external-kits.mjs <kits-path> <kits-sha> physics` and repeat with `gpu`. The first offline install lacked Rapier. Locked dependency installation then succeeded. The two providers and clean consumer used the same Engine package digest. The GPU fixtures use mocks. Rapier replacement used a staged host.
7. [The Open Above evidence](../../evidence/2026-12-13-physics-queries/validation.json) is prior staged evidence. This audit did not run the game, the complete release suite, native hardware, independent release review, hosted checks or publication. Keep those gates open. The generated matrices retain all statuses and hashes. Current development totals are 18/67 packages, 168/461 Kit rows and 1,176/3,268 actions.
