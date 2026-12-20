# Typed Sequence and Factory

Install createDataKit(), createSequenceKit() and createFactoryKit({resolve}) using the runtime Kit installer. Import from nexusengine/domains/runtime/sequence and nexusengine/domains/factory. The resolver maps a capability ID to an installed operation or a trusted data definition. Declare immutable versions and supply fingerprints for implementation changes. Only trusted host code supplies execute functions.

Call engine.n.factory.open(id) then await session.produce(inputs). Reopen using factory.reproduce(receipt). The lock binds the definition, capability identities and versions. The Engine state digest detects drift, never authenticates a source. Keep source commits alongside the receipt.

A definition declares id, version, inputs, outputs, steps and publish. Each step supplies id, use, version and bind. Bind each port to input.name or earlierStep.output. Dependencies and explicit after arrays determine sequential waves. Independent siblings run together. Each operation receives cloned inputs, scoped random, signal, tick and instance path. Return a record of declared outputs. Use deterministic JSON values and declare pure only for operations whose results depend on their inputs and stable path. Never use tick or external effects in pure providers. Repeated calls reuse unchanged pure steps. Use force for full regeneration.

Use a boolean when binding and otherwise output mappings for branching. Repeat 1–256 times with the last output published. Limits are 32 nesting levels, 1024 compiled capabilities and 4096 invocations. Independent branches stage results until completion. Unexpected edges, cycles and duplicate writers are excluded by preflight and single-source port bindings. Cancellation prevents publication. External effects require cooperative abort or a host transaction.

Use run(values,{step:true}) and resume() for wave stepping. Use pause, cancel and inspect for supervision. Trigger declared events through react or bindEvents with a subscribable surface. Advance an interval in seconds through advance(delta, valuesOrOccurrenceMapper). The host owns the clock. Use independent sessions for independent clocks. Serialize overlapping events at the host.

## Compatibility inventory

- Retain flow, group, waitForEvent, frameCondition and timingWindow as control or reaction nodes.
- Express phase and objective as configured groups for new definitions.
- Delegate waitForResourceCondition, waitForQueryEnter, subscribeSurface, emitEvent, setState, installKit and telemetryMark through supplied service operations in new compositions.
- Supply playerVerb, collect, reachZone, surviveDuration, routeFollow, cargoPickup, vehicleControl, waterHazardResponse and cameraBeat through domain capabilities in new compositions.

Old graph and node APIs remain callable for consumers including Authoring. Production compiles into nested node groups, without changing legacy node meanings. See tests/sequence-production.mjs for runnable definitions.

## Agent operations

Register an Agent Decision profile as an ordinary operation. Each question ID
becomes a port. Choices produce strings, scores and probabilities produce numbers.
The host supplies the installed Decision Kit, current goal binding and an Inference
pool with a classification adapter. The operation runs without an Agent Loop.

```js
import { createAgentOperation } from "nexusengine/kits/agent/operation";
import { createFactoryService } from "nexusengine/domains/factory";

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

const factory = createFactoryService(id => id === style.id ? style : resolve(id));
const session = factory.open({
  id: "film", version: "1", inputs: { prompt: "string" }, outputs: { style: "string" },
  steps: [{ id: "direction", use: "visualStyle", version: "1", bind: { prompt: "input.prompt" } }],
  publish: { style: "direction.style" },
});
const { outputs, receipt } = await session.produce({ prompt: "A documentary about coral reefs" });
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

Use the production host's `kit_factory` (also `production.factory`) with a writable workspace.
A workflow step declares its existing `id`, `use`, `version`, `bind`, a Decision
`profile` and an `agent` reference such as `{"id":"design","version":"1"}`.
The profile owns the allowed answers and output names. Input ports default to
strings. Supply a typed `inputs` map for other port types. A later step reads
`direction.style` exactly like any other output. See `examples/factories/cinematic.nexus`.

The optional step resolver passed to createFactoryService handles declared agent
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
node src/cli.mjs --workspace /path/to/project --write kit_factory '{"runId":"sky-1","inputs":{"prompt":"A floating city at dawn"}}'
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
