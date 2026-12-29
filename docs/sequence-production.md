# Universal Sequence

Use `engine.n.sequence` for gameplay, authoring and reproducible construction.
A factory is a reusable composition. A definition object and its JSON text in a
`.nexus` file describe the same typed data and flow. Only installed kits and
trusted host resolvers supply executable code.

## Public API

```js
const sequence = engine.n.sequence;
const report = sequence.lint(document, { inputs });
if (!report.ok) throw Error(JSON.stringify(report.diagnostics));
const prepared = sequence.prepare(document, { context });
const output = await prepared.run(inputs);
const recorded = await sequence.run(document, inputs, { context, record: true });
const verified = await sequence.reproduce(recorded.receipt);
```

Use this comparison for deterministic work. Calling all three methods executes
the work three times. For ordinary execution use one call. Recording adds a
receipt and trace alongside the same output. A receipt includes the source,
context, inputs, resolved versions, provider fingerprints and output digest.
Keep receipts within the same trust and privacy boundary as those values.
Integrity checks detect drift. They do not authenticate callers or provide
authorization. Reproduction forces fresh execution. Restore required state first.

The compiler supplies lint diagnostics with the offending sequence, step,
operation and binding where available. Linting resolves metadata without
executing steps. Host resolution and configuration validators must be pure.
In a detached host import `createSequence` from
`nexusengine/domains/runtime/sequence` and pass `{ resolve, resolveStep }`
as needed. Use a registered ID, directly supplied data or document text.
A prepared session has independent forks, a run trace, lifecycle subscriptions,
cancellation and snapshots. Use `session.evolving(initial, port)` to commit the
selected output as the next input after success. Use `session.manual()` for
synchronous linear commit steps. The owning Project verifies each receipt
before advancing. Use `session.subscribe(listener)` for lifecycle notifications.

## Delivery and reproducibility

Use `engine.n.realtime.events.subscribe(type, listener)` to receive events without
installing Sequence. Interaction publishes semantic actions and sensor entries.
Physics publishes impacts and Schedule publishes cycle occurrences. All use the
same per-engine router. Sequence exposes its dispatch, subscription and surface
binding methods by reference. Subscribe once and keep the returned unsubscribe
function. A targeted event for a released operation cannot wake a later run.

New receipts use `nexusengine.sequence/2` and active saves use
`nexus.operation-run/2`. Each operation fingerprint covers its callable code,
port contracts, execution flags, declared fingerprint, revision and installed
kit identity. A composition binds its definition and resolved children.
Playback also binds the registered players. Core kit stamps include the
catalog revision. A changed build may require recording again.

For custom providers, supply a stable `fingerprint` or `revision` for captured
settings, external code, imported helpers and resources. JavaScript function
text cannot reveal closed-over values. Native and bound callbacks require an
explicit provider identity for recording. Keep definitions and trusted resolvers
deterministic. Different build transforms may change function text.

Reproduction checks receipt integrity and resolves the current dependency tree
before invoking providers. It compares the output digest after execution.
Old production receipts, version 1 Sequence receipts and snapshots retain
their original checks. They cannot attest to code that was never fingerprinted.
For durable checkpoints, persist `prepared.lock` and pass `{lock}` on the next
prepare. Version 1 Agent checkpoints migrate through their declared lock.

## Engine migration

Replace old producer opening with `prepare`, production with `run` and
`{ record: true }`, and replay with `reproduce`. Supply the matching prepared
source and context for historical receipts that lack embedded definitions.
Existing pinned agent documents retain their source identity for checkpoint
recovery. The optional historical document tag has no execution semantics.
For new documents use direct output references.

Use `nexusengine/domains/runtime/sequence` and
`nexusengine/domains/runtime/schedule` as the public paths.
Pass `sequence: false` to omit the default Sequence kit. Schedule and Realtime
can be installed independently. Access the event router through
`engine.n.realtime.events`. Use registered kit operations for commands.

| Former behavior | Native owner and migration |
| --- | --- |
| flow, group, phase, objective | Nested definitions, flow, phases and typed results |
| waitForEvent, subscribeSurface | Realtime routing, event bindings and cancellable watches |
| waitForResourceCondition, waitForQueryEnter | Named resource and query surfaces with observation predicates |
| emitEvent, setState | Realtime emit and local or permitted resource writes |
| installKit | Runtime installation through a trusted provider |
| collect, cargoPickup | Event-driven accumulation with a completion condition |
| playerVerb, reachZone | Interaction operations and sensor entry |
| routeFollow, vehicleControl, waterHazardResponse | Domain commands driven by event, state or tick observations |
| surviveDuration, timingWindow | Schedule timers, scoped watches and first-finished selection |
| frameCondition | A tick surface for the lifetime of an active observation |
| cameraBeat, telemetryMark | Camera movement and Diagnostics marks |

Use a host-provided operation for each UI or entity command. Keep its ports,
configuration validation and side effects in the owning kit. For deployment,
install trusted dependencies before preparing a document that needs them.
A runtime installation operation can request a provider by ID from
`runtime.providers`. It cannot introduce unregistered code.

`realtime.watch` accepts a step configuration with `event` (name or names) or
`surface` (registered label or `tick`). It returns `event` and `state`.
`where` filters records, `write` updates local state and `until` determines
completion. Conditions read `event.payload` or `state` through paths and can
combine `all`, `any` and `not`. Writes use state-relative keys, signed numeric
increments or a reference such as `$event.payload.id`. A host can permit
specific resource targets for `realtime.write` via `realtime.writableResources`.
Unsubscribe persistent bindings when their owner is disposed.

A composition declares id, version, inputs, steps and output references. Explicitly typed documents use outputs and publish. Each step supplies id, use and input bindings. Version pins remain required with explicit output schemas. Bind each port to input.name or earlierStep.output. Dependencies and explicit after arrays determine sequential waves. Independent siblings run together. Each operation receives cloned inputs, scoped random, signal, tick and instance path. Return a record of declared outputs. Use deterministic JSON values and declare pure only for operations whose results depend on their inputs and stable path. Never use tick or external effects in pure providers. Repeated calls reuse unchanged pure steps. Use force for full regeneration.

Use a boolean when binding and otherwise output mappings for branching. Repeat 1–256 times with the last output published. Limits are 32 nesting levels, 1024 compiled capabilities and 4096 invocations. Independent branches stage results until completion. Unexpected edges, cycles and duplicate writers are excluded by preflight and single-source port bindings. Cancellation prevents publication. External effects require cooperative abort or a host transaction.

Use run(values,{step:true}) and resume() for wave stepping. Use pause, cancel and inspect for supervision. Trigger declared events through react or bindEvents with a subscribable surface. Advance an interval in seconds through advance(delta, valuesOrOccurrenceMapper). The host owns the clock. Use independent sessions for independent clocks. Serialize overlapping events at the host.

## Composition flow

Core parses data and validates public port contracts. One compiled plan can be
shared by calling `fork()` for independent instances. A document may include
local compositions in an array of `definitions`. Each has the same input, step
and output format. References such as `input.speed` can feed many ports. Supply
a separate binding wherever an override is desired. A missing optional input
leaves the kit default in control. Use `after: ["entry"]` for ordering without
passing a trigger object. Older start and trigger bindings remain supported.

Each step has a phase of `before`, `during` (default) or `after`. Every level
waits for its child phases to finish. Within each phase All (default) joins
independent branches by dependency, and Linear follows declaration order.
For a branching flow, during steps have the same output schema and are independent.

| flow | During behavior |
| --- | --- |
| Choice | Run the step whose ID matches the string at `choose`. |
| FirstFinished | The first terminal branch wins. Its failure fails the group. |
| FirstSuccess | Ignore individual failures until one succeeds or all fail. |

Publish `winner.id` and `result.port` or bind them in the after phase. Missing
branches, incompatible result contracts and cyclic dependencies fail preflight.
Use bounded repeat for existing producers. Tied immediately ready branches use
declaration order. For handle races use `sequence.firstFinished` or
`sequence.firstSuccess` for delivery order and immediate loser cancellation.
`sequence.wait` consumes one handle. Cleanup runs on success, failure and
cancellation. After steps execute only for successful work. A late operation
can be addressed by dispatching with the live `operationId(step)` in metadata.
Timer clients can read `progress(step)` without advancing a second clock.

Snapshots from the original 0.0.6 branch and the kit integration baseline
can carry the previous catalog identity. Migrate only the known catalog stamp.
Kit identity, schema and content checks still apply. Build kits sharing a
subdomain now own separate state. Use each service's own snapshot and restore
pair, including `snapshot()` with `loadSnapshot()` for Build execution.
A snapshot saved under a sibling kit ID belongs to that sibling.

Try `node examples/kit-integration/adventure.mjs`. The bridge and tunnel use
the same interaction definition. The host supplies the available routes, story
and elapsed time. See tests/sequence-production.mjs for executable examples.

## Agent operations

Register an Agent Decision profile as an ordinary operation. Each question ID
becomes a port. Choices produce strings, scores and probabilities produce numbers.
The host supplies the installed Decision Kit, current goal binding and an Inference
pool with a classification adapter. The operation runs without an Agent Loop.

```js
import { createAgentOperation } from "nexusengine/kits/agent/operation";
import { createSequence } from "nexusengine/domains/runtime/sequence";

const style = createAgentOperation({
  id: "visualStyle", version: "1", inputs: { prompt: "string" },
  profile: {
    id: "direction", version: 1,
    questions: [{ id: "style", type: "choice", instructions: "Choose a visual style",
      options: ["realistic", "stylized", "unknown"] }],
  },
}, {
  decision: engine.n.decision, modelId, inference: { pool, adapter },
  binding: { goalRef: "film", goalVersion: 1, sourceRevision, evidenceRefs: [] },
});

const sequence = createSequence({ resolve: id => id === style.id ? style : undefined });
const session = sequence.prepare({
  id: "film", version: "1", inputs: { prompt: "string" }, outputs: { style: "string" },
  steps: [{ id: "direction", use: "visualStyle", version: "1", bind: { prompt: "input.prompt" } }],
  publish: { style: "direction.style" },
});
const { outputs, receipt } = await session.run({ prompt: "A documentary about coral reefs" }, { record: true });
```

Bind a later step's string input to `direction.style` to pass the result forward.
Use a classification provider returning typed answers and usage as described in
[Agent Decision](AGENT-DECISION.md). Only validated, answered decisions advance.
The optional host callback `onInference(result)` receives usage and attempt details
even for unsuccessful inference results.

Retain the decision snapshot with production receipts. Matching operation definitions,
model, binding, step path and inputs reuse the recorded judgment. For offline
reproduction restore the snapshot, register the same operation with `replayOnly: true`
and call `session.reproduce(receipt)`. Missing records then fail before inference.
For fresh generation increment the definition's integer `revision` (default 1)
and reopen the producer. Keep the old revision for replay.

## Interchangeable agent producers

Use the production host's `kit_sequence` with a writable workspace.
A workflow step declares its existing `id`, `use`, `version`, `bind`, a Decision
`profile` and an `agent` reference such as `{"id":"design","version":"1"}`.
The profile owns the allowed answers and output names. Input ports default to
strings. Supply a typed `inputs` map for other port types. A later step reads
`direction.style` exactly like any other output. See `examples/factories/cinematic.nexus`.

The optional step resolver passed to createSequence handles declared agent
steps only. It selects trusted producers under kits/agent/agents. Basic selects
once. Design, Art, Interaction and Craft run an internal selection and review
sequence under Agent Loop. They may revise once using the original context and
previous decision. These decision roles cannot edit source or certify artwork.
The existing creative authoring runners handle authorized source changes separately.

Set NEXUS_AGENT_ENDPOINT to the authorized OpenAI-compatible local base URL ending
in /v1 and NEXUS_AGENT_MODEL to the model ID. The host supplies JSON-schema choice,
probability and score classification. Defaults are 100 calls, 100000 tokens and
30 minutes per production; the host may constrain maxModelCalls, maxTokens and
maxWallTimeMs in budgets. The workflow cannot supply credentials or endpoints.

From the installed Kit, use an existing workspace:
```sh
node src/cli.mjs --workspace /path/to/project --write kit_sequence '{"runId":"sky-1","inputs":{"prompt":"A floating city at dawn"}}'
```
Omit file for the bundled example or give a workspace-relative .nexus path.
Use basic:true with a distinct runId for a baseline. Repeat identical inputs and
runId to resume. The workspace journal retains decisions and loop checkpoints.
Re-enter interrupted passes from retained judgments; unresolved in-flight calls
block until reconciled. For a host interruption first inspect the pending request
with kit_status and follow kit_recover. Never discard an uncertain inference to
retry it. Use replay:true with the original inputs and model for offline replay.
Changed instructions, documents, selection, provider or versions require a new
runId. Output includes fields, trace, receipt, journal file, usage and role summary.

## Installed operations

Supply an `operations` array to a runtime or domain service kit. The installer
stages each unique ID before installing the kit, then publishes the operations
to that engine only. Declare string versions, typed ports, and an execute
function. Update provider fingerprints when external dependencies change. Operations
are available to consumers installed earlier or later. Use
`engine.n.sequence.discoverOperations()` to inspect the actual providers.
A trusted host resolver takes precedence over installed operation IDs.

```js
engine.installKit(defineRuntimeKit({
  id: "measurement",
  operations: [{
    id: "measurement.double", version: "1", pure: true,
    inputs: { x: "number" }, outputs: { value: "number" },
    execute: ({ x }) => ({ value: 2 * x })
  }]
}));
const run = engine.n.sequence.prepare(JSON.stringify({
  id: "example", version: "1", inputs: { x: "number" },
  steps: [{ id: "scale", use: "measurement.double", bind: { x: "input.x" } }],
  outputs: { result: "scale.value" }
}));
const { result } = await run.run({ x: 4 });
```

The native loader accepts direct output bindings and infers their types from
the resolved operations. Each engine has one installed version per operation.
Explicit step versions must match. The compiled identity includes the actual
version, provider identity and supplied context. Legacy producers retain
their typed outputs, publish mapping and explicit versions. A vector3 is a
three-element array of finite numbers. Kits can declare a type parameter such
as `$T` on multiple ports. The first bound input fixes the type for that step.
For example, `sequence.select` can choose two strings, numbers or effect
descriptors, and its result keeps the type of the alternatives.

Call `session.bindTrigger(type, projectInputs, report)` to run on an existing
Realtime event. Projection may return undefined to skip an event. The return
value unsubscribes. Use one session per independent concurrent consumer.
Use `engine.n.sequence.bindOperationEvents(surface, type, project)` for an
existing domain surface. A pending kit operation can wait for a matching
payload through `await run.wait(run.watchEvent(type, predicate))`. The run
abort signal is authoritative. Use `run.watch((complete, fail, saved) => ...)`
to own a cancellable resource and return its cancel and snapshot methods.
A handle is local to its execution. Completion order breaks ties. The first
terminal result releases other pending handles and propagates failure.
Only installed code can provide an effect player with `effect` and `play`.

Save `session.snapshot()` alongside the owning domains' snapshots between
events. Cancel the old session, restore the same domain state and call
`session.restore(snapshot)` on the same locked definition. Completed operation
outputs are retained and outstanding waits rebind. Persist custom progress in
the subscription snapshot. Unfinished custom operations must be restartable.
Treat checkpoints as trusted application state. External side effects require
their own transaction or idempotent operation ID. Do not replay live effects
as deterministic operations.

## Regression scope

On a clean candidate run
`npm run qualify:regression -- --version 0.0.8 --out /absolute/path/to/new-report`.
The [0.0.8 policy](../.agent/versions/0.0.8/qualification-policy.json) pins the
previous version as the comparison baseline. Compare public paths, service owners,
document operations and migrated content with that source.
See [local qualification](LOCAL-VALIDATION.md) for the separate release review.

## Integrated references

Use `nexusengine open examples/kit-integration/LavaImpact.nexus` for a single
file or `node examples/kit-integration/serve.mjs` for the eight-scene selector.
The shared player accepts pointer, touch, keyboard and gamepad input. Press R to
restart or Escape to cancel. Crossing also accepts terminal input through
`node examples/kit-integration/adventure.mjs`.

- LavaImpact supplies the closed source solid, material, particle system and
  physical settings as data. World Contact converts travel and force into work,
  and the mesh service uses the seeded impact region. Playback consumes the
  generated effect layer independently of recording and export.
- Crossing defines its three named targets, timer and route outcomes in data.
  Pick a path, press 1, 2 or 3, or let the flood timer expire.
- Fracture supports closed, convex, outward-wound solids before attribute
  authoring. Inputs are in the same local space. The impact center lies inside
  or on the surface. The profile supports up to 24 fragments and 64 planes
  per cell. Energy divided by toughness limits the additional fragments.
  Separation ranges from 0 to 0.5. Unsupported solids fail before publication.
- VolcanicEruption uses the Sequence loader. Route Physics sensor transitions
  through Interaction. Advance Schedule in seconds with unique operation IDs
  and supply a camera controller. Camera offsets decay independently of
  smoothing. Material emission is a linear RGB override in the appearance
  descriptors. Renderers consume these values. Effect players dispatch by
  kind to installed kits. The particle result signals successful launch.
  Playback advances on the host's fixed simulation ticks.

## Native composition in 0.0.8

Start with a single scene and a local `definitions` array. Move a definition to a
separate file when it needs an independent version or a second consumer. A
prefab is an ordinary composition called by one or more steps. Keep assets by
identity, place instances with their own transforms and bind values at the call
site. Recording a deterministic run makes this same document a factory.

Use `discoverTypes()` and `discoverOperations()` on the installed Sequence kit.
The full reference installation is indexed in docs/generated/NEXUS-OPERATIONS.json.
A method name there maps to a document operation or a reason it remains in the
host. Install only the kits a project needs. The host supplies storage, providers
and permissions. Documents contain data. They cannot supply JavaScript methods.

### Inputs and references

An ordinary string binding like `input.size` or `mesh.result` reads a port.
Wrap literal strings and other constants in `{"value": ...}`. Compose an array
with `{"items": [bindings...]}` and a record with `{"fields": {"a": binding}}`.
Use `sequence.read` for a checked path through a result. Declare typed inputs
and optional `defaults` at each level. A supplied value overrides that port.
Kits can declare versioned namespaced dataTypes with a validation function.
The compiler includes their identity in its lock. Use named inputs from
[operation discovery](generated/NEXUS-OPERATIONS.json). Bind a literal with
`{"value": 2}`, a shared input with `"input.energy"` or an earlier result
with `"light.value"`. Event actions use `"event.targetId"` and the same
record and array bindings. Independent overrides affect only the chosen input.
JavaScript services retain their original call signatures. Provider access stays on the host.

Declare `imports: [{ref:"Volcano.nexus", version:"1"}]` to expose its root
definition, or add `name` for a local definition and `as` for an alias. Use
project-wide symbolic keys. Resolve the entire graph before invoking any step.
Pass loaded values as `documents` and `assets` maps to lint, prepare, run or
reproduce. Synchronous resolver callbacks and installed Asset values are also
supported. Load remote data through the trusted Asset provider first. A local
`assets: {clay:{ref:"surface/clay"}}` declaration can feed a port with
`{asset:"clay"}`. Pin the optional hash to require exact content. Documents,
referenced assets and operation implementations are locked transitively.
An earlier release lock stays strict by default. For reviewed changes a host
may supply an explicit migrations array of exact {from,to} lock pairs to prepare
or reproduce. Compare source, resolved inputs, provider versions and expected
outputs on the preserved build first. Receipt integrity and output checks
remain mandatory. Never read these pairs from project data.

### Editable content

Use `authoring.<command ID>` with an args record for one command. Use
`authoring.commit` with an operations array for one atomic edit. Use a stable
requestId and epoch for durable edits. Project controls preview, validation,
revision conflicts, undo and redo. Direct kit calls and Sequence share the
same writers. Resolve live state and mutations separately from pure generation.
Use `scene.compose` with nodes, meshes, materials, effects, lights, cameras,
animations, components or child instances. A child has id, scene and optional
transform, parent and overrides keyed by local node ID. Assets sharing an ID
must agree. A static scene has no mandatory effect. The Configured Scene
Project can save a hierarchy, instantiate it, edit a linked template with
updatePrefab, suspend or resume with setInstanceActive and disposeInstance.
Exported assemblies contain the evaluated hierarchy for older consumers.

### Examples

Run `node examples/kit-integration/serve.mjs` and visit
`/examples/kit-integration/composition.html`. EclipseDial samples a rotating
needle. WaterSplash bakes a physical impact. Volcano assembles a nested vent
and exposes the Erupt interaction. VolcanicIsland shares it across three
placements. StarterPerch listens for travel and inspection before publishing
a narrative cue. Select VolcanicEruption to play the crater sequence.

### Declarative playback

Use inline defaults, context, definitions, display and playback for a portable
single file. Context declares domain parameters for operations. The host can
override individual parameters in each domain. Explicit step bindings take
precedence. Repeated calls can use the same defaults or supply independent
overrides. Asset bindings can supply whole defaults and domain settings. The
linker checks their versions and hashes and records resolved dependencies.

All eight integrated examples can open from file or URL without a companion.
For previous projects, migrate presentation data explicitly with
`node scripts/migrate-nexus-document.mjs old.nexus old.play.json > new.nexus`.
The second argument is optional. An application may also pass an explicit
`presentation` option. Inline fields take precedence over supplied presentation.

An optional display names the reusable definition which constructs the view.
Same-named inputs are shared with the running sequence. Override displayInputs
separately. The shared player forwards user actions to the mounted session.
Components support target proxies, range checks, labeled controls, onEnter and
onActivate actions. An action can emit an effect, control animation, run a
nested sequence, or present a message. Event bindings may filter by match
and map payload fields to sequence inputs through bind. The result output name
selects one of the authored cases. Inspect session.message or await
session.completion. Cancellation releases outstanding watches. Reset starts a
fresh run. The terminal adapter and browser use the same clock and results.

Playback can declare particles, camera, lights, material, shapes, textures,
bindings, instructions, events and result. Lighting describes scene lights.
Camera controls framing. Render consumes the current mesh and particle state.
The particle system resolves acceleration fields, wind and world sweeps, then
triggers child emissions from measured contacts. VolcanicEruption provides a
working example. No runtime shader, resolver or callback is loaded from data.

### Scene appearance

A scene can omit every visual setting. Render supplies a warm key with shadows,
a cool rim, hemisphere fill, reflections, ambient occlusion, restrained bloom
and filmic tone mapping. Camera frames the assembled bounds for the viewport.
A tracked view or authored assembly camera keeps control of its projection.

Set individual values in the document's `playback` object.

```json
{
  "camera": { "fov": 44 },
  "exposure": 1.05,
  "backgroundColor": "#182432",
  "material": { "roughness": 0.36 },
  "quality": { "bloom": 0, "shadowSize": 512, "targetFps": 60 }
}
```

Matching `open` presentation data supplies project defaults. Document values
take priority field by field. Camera fields inside `camera` take precedence
over flat fields in the same layer. Lists replace lists. `lights: []`
disables the default rig and its environment. Assembly lights stay independent.
`weather.cloudiness` varies the default key and fill. `weather.visibility`
supplies the distance for fog unless `fog` specifies a range or is false.
Materials inherit by surface, then by `components[nodeId].render.material`.
`castShadow` and `receiveShadow` are independent node render flags. The
authoring material contract defines texture slots. `playback.textures` maps
image IDs to objects with `width`, `height` and row-major `rgba` bytes.

`quality` accepts `shadows`, `antialias`, `smooth`, `effects` and `adaptive`
as booleans or `"auto"`. The default shadow map is 1024 pixels per side.
`ambientOcclusion` and `bloom` accept strengths from 0 to 1. An explicit
strength overrides the group switch. `gain` is a linear RGB multiplier,
`toneMapping` accepts `aces`, `linear` or `none`, and `environment` sets
reflection and indirect light strength. An explicit `renderScale` (0.25 to 2)
locks resolution unless `adaptive` is true. Adaptive views shrink after 12
slow samples and recover after 90 fast samples. `pixelRatioLimit` defaults to
2. These choices affect presentation only.

### Adaptive hybrid lighting

The configured viewers automatically sample opaque surfaces in linear RGB.
Direct diffuse, reflected light and occlusion use separate
terms. The default keeps realtime direct lighting and replaces the earlier
uniform bounce estimate with local illumination. Set `playback.lighting` to
`false` for the earlier presentation. An explicit empty light list stays
unlit unless a contribution is requested. Emission and specular remain live.

```json
{
  "playback": {
    "lighting": {
      "mode": "auto", "spacing": 2, "reach": 12, "adaptiveSampling": true,
      "bounces": 3, "convergence": 0.001,
      "budgetMs": 2, "samplesPerFrame": 512, "memoryBytes": 16777216,
      "blendFrames": 8, "settleFrames": 12, "interval": 1,
      "nodes": { "wall": { "mode": "baked" }, "actor": { "mode": "probe" } },
      "materials": { "glass": { "mode": "realtime" } },
      "meshes": { "column": { "tileSize": 4 } },
      "period": 1200,
      "keyframes": [
        { "tick": 0, "weather": { "cloudiness": 0 } },
        { "tick": 600, "weather": { "cloudiness": 1 } }
      ]
    }
  }
}
```

Scene, mesh, material and node overrides apply in that order, field by field.
They accept `mode`, `indirect`, `tileSize` and `adaptiveSampling`.
An omitted strength inherits `quality.indirect`. Explicit zero survives.
`auto` stores indirect light. `baked` also substitutes occluded direct diffuse
after the complete map arrives. `realtime` skips the map. `probe` samples the
eight surrounding points. Moving geometry uses live direct lighting until
stable. Lightmaps use a temporary chart on a separate UV channel per instance.
The approximation uses material factors and triangle normals. Fine texture
variation and transmission caustics remain outside this diffuse approximation.

Automatic charts use triangle area, aspect and light variation across the rig.
A fixed `tileSize` (2–16) keeps the original uniform sampling unless you
also enable `adaptiveSampling`. Otherwise the base size is 3. Charts keep
the same layout between keyframes. Moving meshes switch to probes, then
return to their own charts after settling.

`bounces` (0–8, default 3) limits diffuse transport for the entire rig.
Zero skips indirect transfer. One uses the first reflection and emission.
Every later pass transfers only the previous pass's energy, with clamped
diffuse reflectance and bounded projected solid angle. Propagation stops
when the peak new radiance falls to `convergence` (0–1, default 0.001).
Raw `lighting.bake` requests still default to one bounce. Both paths use
the same calculation for maps and probes.

Use matching light IDs, kinds and order for all keyframes, beginning at tick
zero. Supply a complete `lights` list per keyframe for custom rigs. Weather
drives the default rig. The viewer prepares both endpoints and interpolates
them from simulation time. Without keyframes, call `session.setLights(lights)`
and redraw to update a rig. Reopen to change its topology. Use `view.lighting.inspect()`
to check queued work, resident maps, probes, evictions and provider fallbacks.

To integrate streamed terrain, call `await view.lighting.stream(cells, center,
load)` and redraw. Supply Terrain cells with stable IDs, x/z, active and
revision, a cell-space center and a loader returning world-positioned Mesh
instances with independent materials. Render the same instances in the world.
Increment revision on replacement. The caller owns geometry, visibility and
materials. The lighting host reuses Asset residency and releases only its
derived maps. Preload adjacent cells within `preloadRadius` (default 1).
Include a border at least as wide as `reach` for consistent illumination.
Stable world coordinates let adjacent cells share probe samples.

The per-frame CPU budget is cooperative. Overruns reduce batch size. The
`maxTriangles` limit (512 by default) bounds nearby occluders and reflectors.
Large receivers use probes. Inspect `limited` and `dropped` before raising
limits. `memoryBytes` caps resident numeric record payloads and GPU map
payloads separately. It excludes JS object overhead and provider scratch.
The browser uses IndexedDB when available. Pass `lightingCache` with Asset
get/put/delete methods for alternate storage or set `cache: false` to skip
persistence. Completed content-keyed results survive reopening. Superseded
work is discarded. Only presentation data enters this cache.

Build accepts `precompute: true` for finite geometry compositions, including
a game's separate display definition. Only the resolved construction steps
run. Build and both viewers use the same nested lights, parent visibility,
world transforms and regional light selection. Each record includes a key
for the selected surfaces, lamps, chart and transport settings. A change
outside those dependencies can reuse the record. Older cache formats miss
once. Reuse requires matching dimensions and digest.

For a resolved scene, call `precomputeSceneLighting(scene, playback, previousRecords)`
from `nexusengine/kits/simulation/configured-scene-runtime` and supply
the returned array as `lightingRecords` to open. You can omit the previous
records for a first bake. A trusted `lightingProvider` may execute the Compute
graph with kernel `lighting.bake`, returning the direct/indirect sample pairs
in `outputs.bake`. Rejected jobs fall back to the CPU. Public Sequence operations
are `lighting.bake`, `lighting.sampleProbe` and `lighting.blend`.

For portable graphics, opt in with `playback.lighting`. WebGL2 and Android
OpenXR use bounded indirect vertex samples on stationary PBR draws. Changing
objects fall back to realtime shading. NexusGL and fixed-function views retain
their existing shading. Inspect `graphics.limitations` before targeting them.

### Lighting and surface controls

In the configured browser viewers, the default rig estimates diffuse bounce
from the area and color of visible surfaces. Set `quality.indirect` (0–1,
default 0.72 for hybrid lighting, 0.22 for the earlier viewer) to control this contribution. Supplying lights starts with
zero indirect and environment strength. An area light uses `position` and
two half axes `halfU` and `halfV`. Their cross product points into the scene.
Four samples share its intensity. Spot cones use `innerAngle` and `outerAngle`
in radians. Use `shadowSoftness` (0–8) on the profile or a light. Directional
shadows fit the scene. With the Three SunLight addon, `cascades: "auto"`
splits wide scenes above radius 20. Set true or false to override.

`contactShadows`, `screenSpaceReflections` and `probeStrength` accept
strengths from 0 to 1. All three honor the effects switch by default.
Disabling shadows also disables contact shadows. Reflections use the visible
depth buffer and one shared scene capture for glossy surfaces. Depth tracing
falls back to the environment off screen. At reduced adaptive resolution the
viewer drops screen reflections and refreshes the capture less often.
`playback.probe` accepts false or a Lighting local or environment probe.
Set `position`, `materialIds`, `resolution` and `updateMode` as needed.
The default local probe samples a 64 pixel cube and checks for changes every
24 frames. `qualityBudget` limits resolution, memory and update frequency.

Materials accept `clearcoat`, `clearcoatRoughness`, `transmission`, `ior`,
`thickness` and `environmentIntensity`. A material `graph` bakes linear color
when a base color texture is absent. `quality.surfaceDetail` (0–1) and
`quality.detailSeed` control fine surface variation. Material `detail` and
`detailSeed` override those values. Set detail to zero to keep uniform
surfaces. Authored normal and metallic-roughness maps take priority.
Generated detail uses the mesh UVs when available. For meshes with missing
or zero-filled UVs, Authoring supplies a separate display projection. It uses
spherical coordinates for smooth radial surfaces and face planes elsewhere.

Portable `graphics` can supply its own `quality`, `exposure`, camera, light
and clear color. When opened for display, the session reports the same
resolved quality profile as the portable renderer. Inherited material base
colors use linear RGB. Authored unlit tints retain their display values.
Automatic framing adapts to the container while authored cameras and tracked
view matrices remain in control. Opaque `shading: "pbr"` preserves normals,
UVs, tint, metallic and roughness through WebGL2, NexusGL and the Android
OpenXR graphics stream. Bind `colorTexture` to an sRGB texture and
`normalTexture` to a linear texture with `normalMap: true`. WebGL2 and
NexusGL can also render directional shadow maps. NexusGL uses its own
display curve. Reference materials and the fixed-function desktop OpenXR
path use per-face colors. Native application frame streams retain their own
atlas. The common `graphics.limitations` list covers effects unavailable on
at least one portable provider. Use the configured
browser viewer for the full surface and screen effects.

### Open and play

Use `nexusengine open path/to/scene.nexus` to start the loopback viewer. Open
the printed URL. The browser host requires the Three peer. Use
`nexusengine open path/to/scene.nexus --headless --ticks 60` for a bounded
simulation or add `--out scene.glb` or `--out scene.fbx` for authored geometry,
PBR materials, hierarchy and supported tracks. Existing destinations are protected.
Runtime components and live particle systems stay in the Nexus document.
Inspect the omitted list and the native provider report for each export.

```js
import { createEngine } from "nexusengine";
const host = createEngine();
const play = await host.open("scene.nexus", {record:true});
play.step(1/60, {x:1,y:0});
const saved = play.getSnapshot();
play.pause();
await play.loadSnapshot(saved);
play.resume();
const imageState = play.frame;
play.dispose();
```

Use a URL in the browser. A JSON object or JSON text can supply the root in
either host. Files resolve relative to the root bundle, with local realpath
containment and same-origin URL restrictions. Maps and host loaders can supply
logical assets and documents. Use JSON data for file assets. A host retains
control of installed custom kits, permissions, compute and resource providers.
The generated manifest lookup resolves only known operation owners. Opening
uses a fresh engine for each session. Retrieve installed services on
`play.engine.n`. Pass per-kit `config` or a fresh list of host `kits` to open.
Use `replace:false` to keep an independent session or `mount:false` to build
without mounting. A replacement only disposes the previous session after
construction. The session owns its subscriptions and clock. Call `step` once per
simulation frame with up to 50 ms of elapsed time. Do not tick its engine again.

A scene output can include `components` keyed by instance ID. A player binding
uses configured locomotion. A sensor describes its shape. Set `interactive` and
an optional `range` in world units for selectable nodes. Use `onActivate` with
an effect index, an animation command (toggle or restart) or a named local
sequence and its inputs. The Interaction service publishes the action. Schedule
handles timers and repeating intervals in fixed particle ticks. A root with
`display` names a local scene builder. Its gameplay flow runs in the background.
Observe `completion` for its result. Snapshot waiting operations only where
the kit provides restoration. Finish transient activation actions before saving.
Use `prepared.reproduce(receipt)` to check the recorded build against resolved
dependencies. Interactive input after construction belongs to the live session.

### Particle simulation

The default path uses seeded CPU integration. An emitter can bind a mesh as
`surface.mesh`, optionally filtering by normalYMin and a vertex densityAttribute.
Use normalSpeed for initial velocity. Launch with an anchor to follow its
world transform at each birth. Existing particles retain world positions.
Enable `collision.world` to query mounted colliders in addition to local ones.
Use Physics query filters, velocity in units per second and a per-tick
`worlds` table for offline evaluation. Relative sweeps handle translating
colliders. Child triggers can inherit velocity and add contact normal speed.

Neighbors are private by default. Give two emitters the same group and
reciprocal layer and mask bits to interact across launches. Tune pressure,
restDensity, cohesion and surfaceTension independently. These are bounded
local particle forces. They do not model a continuous fluid volume.

The optional browser compute provider uses WebGL2 transform feedback for
velocity and position integration. Use `?compute=gpu` in the viewer. The CPU
keeps emission, collision, event order and lifetime ownership. GPU arithmetic
uses single precision. Compare on a tolerance and retain CPU for exact replay.
