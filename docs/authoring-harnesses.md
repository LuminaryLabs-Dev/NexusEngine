# Four composable Authoring harnesses

Design, Art, Interaction and Craft are optional `n:authoring` subdomains. Each
provides portable briefs, planning constraints, capability discovery and
source-bound review contracts, not a second source writer or agent execution loop.
The existing `n:authoring:project` owns all persisted models and changes.

## Install

```js
import { createEngine } from 'nexusengine';
import { createAuthoringDomain, createAuthoringArtKit } from 'nexusengine/domains/authoring';
const engine = createEngine({ kits: [...createAuthoringDomain(), createAuthoringArtKit()] });
const art = engine.n.authoringArt;
const capabilities = art.discover(request, engine.n.authoringProject.tools());
```

Use `createAuthoringDesignKit`, `createAuthoringInteractionKit`, or
`createAuthoringCraftKit` to install another discipline. Existing Authoring
installs do not gain any extra agent or host capabilities by default.

## Boundaries

- Design proposes spatial structure and layout with native Assembly operations.
- Art selects geometry/material/animation operations and reviews their output.
- Interaction authors Sequence/composition definitions; runtime execution remains
  owned by existing Runtime/Interaction services.
- Craft reviews integrated results and directs revisions. It never bypasses
  discipline source owners or mutates the project directly.
- Core contracts check source revisions, allowed tool IDs, current evidence,
  explicit review attribution and bounded budgets.
- `n:harness:routing` resolves authorized capabilities; optional hosts execute them.
- The existing Agent Loop owns continuation, budgets, checkpoints and recovery.
  Interrupted effects must be reconciled, never blindly repeated.

## Optional production execution

Install desired Kits using `createEngineProductionHost({authoringHarnesses:['art']})`.
`createCreativeAuthoringRunner({host,authorize,planner,reviewer,reviser})`
executes a discipline through the existing Agent Loop. Plans contain currently
discovered native Authoring operations; the runner previews and commits through
`production.author`, retains source/validation receipts, optionally invokes
`production.look`, and requests an explicit artistic judgment.

`createAuthoringProgramRunner` composes `production.design`, `production.art`,
`production.interaction` and `production.craft` as ordered Agent Loop steps
followed by independent final verification. It forwards actual output document
references to the next harness; child loops handle only their own corrections.
### Bounded corrections

By default a rejected child stops its program. To let Craft route a correction,
supply a trusted `repair` callback to `createAuthoringProgramRunner` and set
`limits.maxRepairs` on the run (default 0, maximum 64). The callback receives
the current review, previous corrections, goal and target references, signal
and usage port. Return `{discipline, operations}` for a previously accepted
source owner or return null to stop. The host authorizes a fresh child with
its original capability and review policy, then repeats Craft with updated
artifact references. Craft never writes source. Final verification still runs.

Local revisers receive `previousOperations`. The runners stop an identical
finding and correction pair from repeating. Inspect `failure`, the review and
receipts before scheduling any wider repair through the goal supervisor.
A different plan still requires evidence of acceptance. Preserve parent and
child checkpoints by loop ID. Reconcile pending effects before continuing.

Planner, reviewer, reviser and repair callbacks using inference must await
`accountUsage({modelCalls:1,tokens:upperBound})` before dispatch. Configure
both program limits and discipline resource budgets. Defaults allow zero
inference. Each reservation counts against both scopes, including retries.
Use the program's `usage` for totals. Child counts are already included.
The host is responsible for enforcing provider limits and billing. Each fresh
child retains its local step and iteration limits and is capped by remaining
program time. The repair allowance cannot change on resume.

## Evidence limits

A successful command or synthetic fixture is not proof of artistic quality.
A validated FBX export is not proof of a working Unity scene. Interaction
scenario acceptance requires an executable provider and source-bound scenario
evidence; a generic Authoring validation is not a gameplay test. Human or agent
reviews must be explicit, and historical/content approval remains separate.


## Optional Authoring Agent guidance

`createAuthoringAgentKit()` installs `engine.n.authoringAgent` only when requested.
Its `guide({discipline,request,evidence})` method exposes discovered,
source-bound operations from existing Design, Art, Interaction or Craft
contracts. `review` delegates acceptance to those existing discipline
contracts, including required visual evidence and reviewer policy.
It does not execute tools, generate images, supply a model or run an Agent Loop.

A generic Worker receives this guidance as **evidence-linked input**, then its
own decision provider chooses eligible goal actions. The older creative
fixed-phase runner remains available as a compatible recipe. Neither a
successful operation nor a rendered capture by itself establishes artistic
acceptance.
