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

## Installed operations on 0.0.6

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

On a clean 0.0.6 candidate use
`npm run qualify:regression -- --version 0.0.6 --out /absolute/path/to/new-report`.
The previous release matrix remains pinned. The Schedule import moved to
`nexusengine/domains/runtime/schedule`. Regression requires the same kit ID,
constructor, API name and module exports. Release checks keep their own
versioned policy. The historical test filenames still identify their original
behavior groups.

## Integrated references

Run `node examples/kit-integration/serve.mjs` with the package dependencies
installed, and open the printed loopback URL. Preview the impact, then enter
the crater. Open the valve while the countdown is active or let it expire.
Reset to try the other outcome.

- LavaImpact uses Sequence with `{context: impactSettings()}`. The World Contact
  operation projects a supplied position and force. Supply measured energy
  or constant force and travel distance, normal, radius and effective mass
  or a supplied ejection velocity. The ground contact metric alone cannot
  establish physical work. Particle generation returns portable data. Use effects.play to start playback.
  Scene composition retains the editable assembly and mesh sources separately
  from the effect layer. The application launches that record for playback.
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
