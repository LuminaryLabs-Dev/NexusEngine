# Changelog

## 0.0.8 development

- Build resolves linked Sequence documents and records operation support.
- Eligible data operations compile to Rust for native and hybrid hosts.
- Terrain residency, worker cancellation, XR sessions and portable examples
  extend the existing domain APIs. See [scope](RELEASE_0.0.8.md).


## 0.0.7 (Candidate)

- Reduce Camel browser worker stack usage after Asyncify. Exercise nested continuations in WebKit and Firefox.
- Review service behavior against kit-owned state contracts and group provider measurements by domain.
- Domain manifests declare named operation inputs. Stateless calculations install without a mutable state resource.
- Sequence uses one binding walker for inputs, earlier outputs and runtime event payloads. The eight examples carry their own presentation settings.
- Explicit particle compute requests fail when unavailable. CPU simulation and GPU integration continue to share collision and emission behavior.
- Release checks map inherited actions onto current responsibilities and require candidate-specific evidence. See [migration and release](RELEASE_0.0.7.md).

## 0.0.5 (Unreleased)

- Aligned package metadata, runtime version and release documentation with the 0.0.5 development branch.

- Corrected the supported +X/+Z FBX source frame to a 180-degree Y rotation. Full Unity import readback matched all 254,169 valid source triangles one-to-one: positions and UVs unchanged; normal-vector error at most 0.000011. Replaced repeated weld grouping scans with one source-order pass; a 9,600-vertex benchmark retained the identical result and measured 10.7 s to 1.8 s. Existing boundary, attribute and cyclic-weld rejection checks remain in force.

- Restored optional asset inspection with Three.js 0.186 by serving GLTFLoader's SkeletonUtils dependency. A real Chromium wireframe capture passed all six fixed views without console errors.

- Repaired FBX property types, binary footer/header metadata, consumer axis metadata and authored corner-normal round trips. Added bounded ASCII FBX decoding with embedded-content handling and a canonical frame for supported source axes. Unity 2020.3 CLI verified a fresh 50-triangle export and its 50 collider probes; a separate 254,169-triangle transfer matched source positions, UVs and normals with 1,291 sampled collider hits. These are transfer checks, not full terrain optimization or device acceptance.
- Reduced redundant immutable Authoring request/snapshot copies and repeated content-addressed history decoding while retaining disk hash checks and interrupted-operation gates. Carried the Kit's existing ordered-step runner, memory revision checks and inference usage accounting into Engine so repinning preserves optional-loop behavior. Core mesh/import/reducer budgets remain enforced.

- Repaired the optional Graphics Language CPU path with atomic scene transactions, resident meshes/instances, bounded shadow and output ownership, explicit host pacing and per-artifact ABI2 integrity. ABI1 and public captures remain compatible; native/WASM pixels, sanitizer, display and bounded-soak checks pass. See `docs/GRAPHICS-LANGUAGE.md` and [historical evidence](https://github.com/LuminaryLabs-Dev/NexusEngine/tree/5e9d6e260febd165c8779879e2858375c7ff98cc/.agent/runs/2026-10-27-graphics-efficiency/report.md).

- Added `n:agent:decision` typed classifications and evidence-bound proposal judgments, model-neutral loop decision ports with explicit usage/recovery, and an optional TypeSafe runtime adapter. Existing LLM callbacks remain supported; Core selects no model by default. See `docs/AGENT-DECISION.md`.

- Connected the first external Physics runtime slice through bounded Body/Step
  commits and opt-in transactional tick checkpoints. Added clock snapshots,
  static-body sleep validation repair, ECS transactional movement/collision and
  large-journal repairs, and executable regression tests.
- Main-only development now supersedes the old numeric 0.0.5 branch policy.
  This is a partial development milestone, not full 0.0.5 release completion.
  See `docs/PHYSICS-FIRST-SLICE.md` for exact proof and remaining gates.

- Added `n:authoring`: 19 public kits for typed source documents, mesh/curve/modeling, selection/workspaces, brushes/sculpt, UV/material/paint, rig/skin/animation, assemblies, Composition, finite Runtime sequences and publishing packets. `AUTHORING.md` and the executable first-edit example describe supported profiles.
- Added atomic revisions, retry receipts, bounded delta history, immutable shared snapshots, dependency validation and recovery proof across Authoring operations. External Editor adapters supply persistence, rendering, jobs and GLB/PNG encoding.
- Repaired and proved all 12 Physics Constraints kits, including strict descriptor normalization, registry retries, stale revisions, break transitions and atomic restoration. Body detachment remains an explicit guard workflow; no solver was introduced.
- Moved concrete WebGPU Host, Render, Frame and Compute providers to NexusEngine-Kits. Core retains portable provider contracts and public entrypoints; see `docs/migrations/AUTHORING-PROVIDERS.md`.

- Added canonical `n:physics:body` and `n:physics:shape` ownership with provider-neutral body state and portable primitive, mesh, heightfield, compound, and scaled collision-shape semantics.
- Added canonical `n:physics:collider` ownership for body/shape attachment, local pose, material references, collision filtering, sensors, triggers, lifecycle, and exact-once records without detection or solver execution.
- Added canonical `n:physics:detection` ownership for deterministic broad-phase, spatial partition, dynamic-tree, sweep-and-prune, narrow-phase, GJK, EPA, continuous-collision, and normalized result semantics while keeping backend execution replaceable.
- Added canonical `n:render:surface` ownership for portable window, offscreen, swapchain, viewport, scissor, resize, fullscreen, and surface-format state without DOM, native-window, WebGL, WebGPU, or renderer handles.
- Added direct five-package proof fixtures, clean public package imports, and backend-boundary checks so these Core packages remain compatible with future CPU, worker, native, or GPU-backed providers.
- Added canonical `n:render` and `n:render:contracts` ownership with atomic
  Domain, provider, resource, frame, resolved-pass, shader-interface, and event
  contract Kits.
- Added strict portable Render execution records that reject unknown fields,
  duplicate references, backend handles, cycles, non-plain objects, and
  non-finite values.
- Added canonical `n:render:lifecycle` ownership with six atomic provider
  installation, startup, shutdown, reset, snapshot, and recovery Kits.
- Added exact-once provider lifecycle receipts, coordinated rollback, portable
  composed snapshots, and explicit recovery outcomes for in-place resume or a
  required fresh startup.
- Added canonical `n:render:device` ownership with nine atomic device contract,
  feature, limit, capability, memory, queue, lifecycle, loss, and diagnostics
  Kits.
- Added strict portable device records, deterministic feature and limit
  negotiation, exact-once memory and queue accounting, explicit provider
  receipts, loss resolution, and read-only aggregate diagnostics.
- Added canonical `n:render:resource` ownership with ten atomic contract,
  identity, reference, state, lifecycle, cache, budget, upload, release, and
  integrity Kits.
- Added deterministic resource revision lineage, reference-guarded release,
  Device Memory claim mapping, queue-backed provider receipts, content
  integrity evidence, repeat-stable lifecycle state, and semantic cache
  eviction selection without provider execution.
- Added canonical `n:render:buffer` ownership with eight atomic logical Buffer,
  layout, Vertex, Index, Uniform, Storage, Instance, and Indirect Kits.
- Added exact Resource-backed Buffer revisions, explicit portable field
  layouts, bounded typed views, queue-correlated update receipts, immutable
  update rejection, and deterministic snapshot and replay behavior.
- Added canonical `n:render:texture` ownership with eleven atomic Texture
  format, resource, 2D, Cube, Array, render-target, depth, shadow, mipmap,
  stream, and subresource-residency Kits.
- Added exact Resource-backed Texture revisions, strict portable format and
  subresource views, contiguous mip plans, Buffer-bounded stream payloads,
  queue-correlated provider receipts, exact mip content identity, and
  deterministic residency admission and eviction state.
- Added canonical `n:render:shader` ownership with twelve atomic Shader
  contract, language, source, include, module, program, variant, permutation,
  error, compile, reflection, and cache Kits while reusing the existing
  canonical `shader-schema-kit` under `n:render:contracts`.
- Added immutable SHA-256 source closure, acyclic include resolution, strict
  program topology, bounded read-only permutation expansion, capability- and
  queue-validated exact-once compile receipts, normalized provider reflection,
  and resident `shader-program` Resource cache linkage without compiler or GPU
  execution in Core.
- Added canonical `n:render:material` ownership with nine atomic contract,
  binding, parameter, Texture-binding, sampler-binding, instance, variant,
  validation, and semantic-cache Kits.
- Added exact Shader-slot visibility matching, strict portable Material
  composition records, current Texture residency revalidation, deterministic
  composition hashes, and cache rejection after dependent resource eviction.
- Kept renderer-neutral visual meaning and graph planning in Presentation,
  host surfaces in Host, target packaging in Build, and concrete GPU execution
  in external providers.
- Added canonical `n:physics` and `n:physics:contracts` ownership with atomic
  Domain, provider, state, command, event, and query contract Kits.
- Added strict deterministic Physics transport schemas that reject unknown
  fields, backend handles, cycles, non-plain objects, and non-finite values.
- Moved the Physics contract implementations to their manifest-owned semantic
  folders while retaining their generated public package subpaths.
- Added canonical `n:physics:lifecycle` ownership with six atomic installation,
  startup, step, shutdown, reset, and snapshot Kits.
- Split the old installation Kit's immediate-ready lifecycle into explicit
  provider-neutral stages with exact-once receipts, strict sequencing,
  cross-Kit rollback, and portable composed snapshots.
- Removed the transitional `nexusengine/domains/physics/installation` export;
  installation now uses `nexusengine/domains/physics/lifecycle/installation`
  with no forwarding compatibility layer.
- Added canonical `n:physics:material` ownership with atomic friction,
  restitution, density, physical-surface, combine-policy, and registry Kits.
- Added immutable exact-once physical material records and symmetric pair
  resolution with explicit coefficient modes and deterministic precedence.
- Kept renderer materials, authored surface effects, colliders, contacts,
  solver impulses, and concrete provider handles outside the material domain.
- Added canonical `n:physics:world` ownership with atomic world-settings,
  gravity-field, force-field, wind-field, time-scale, simulation-region, and
  immutable Physics world registry Kits.
- Added deterministic uniform, radial, point, gust, and corridor sampling with
  strict portable records, exact-once definitions, stable region precedence,
  world bounds policy, and read-only aggregate Physics world samples.
- Kept authored weather, semantic World regions, Runtime clocks, body response,
  solver execution, visual wind, game routes, and native provider state outside
  the Physics World subdomain.
- Added public contribution, security, operations, and visual-identity guides.
- Added an agent-readable repository profile and reusable repository image
  pack under `docs/assets/brand/`.
- Made hosted release proof provision Poppler explicitly and resolve Android
  `sdkmanager` from the configured SDK root rather than assuming it is on
  `PATH`.
- Clarified package status, publication evidence, and the current license-file
  limitation without changing runtime behavior.
