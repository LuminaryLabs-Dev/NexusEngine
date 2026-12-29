# Start Here

NexusEngine is the reusable Core beneath games, simulations, editors, and agents. It supplies deterministic runtime primitives and universal semantic capabilities. It does not supply every useful feature.

The shortest correct rule is:

```txt
NexusEngine                  universal Core behavior
NexusEngine-Kits             reusable optional behavior
Experiments and games        authored product behavior
Hosts and adapters           platform and vendor implementations
```

## Who This Guide Is For

- Application developers who need to assemble a runtime.
- Kit authors who need to choose an owner and dependency contract.
- Host authors who connect browsers, renderers, storage, networks, or SDKs.
- Agents that inspect and plan compositions through MCP.
- Maintainers moving existing projects to NexusEngine `0.0.8`.

## Start with a result

Use Node 24 for the worked examples. From a checkout with dependencies
installed, run `node examples/guide/basic-engine.mjs` for one tick or
`node examples/kit-integration/adventure.mjs` for a timed decision.
Type `bridge` and press Return within 20 seconds to rescue the last villager.

For your own edits, [Run a Runtime or Simulation](14-runtime-and-simulation.md#make-a-working-copy) shows how to make a
working copy of `examples/guide/monarch/` with the locally packed engine.
Each of these tasks can start there, in any order.

| Goal | Chapter | First useful result |
| --- | --- | --- |
| Place objects or simulate production | [Run a Runtime or Simulation](14-runtime-and-simulation.md) | Two instances or one mill cycle |
| Change a device | [Connect a Sensor with Custom Kits](15-custom-kits.md) | A height gap in metres |
| Reuse an editable definition | [Reuse a `.nexus` Factory](16-nexus-factories.md) | Two independently adjustable posts |
| Inspect an asset or effect | [Export Assets and Effects](17-assets-and-effects.md) | A reopened mesh or ten particle frames |
| Play a game | [Build and Recover a Playable Game](18-playable-game.md) | A crossing you can save and resume |

These are project examples. Choose the data, operations and file arrangement
your project needs. Existing direct calls, isolated tools and authoring
workflows can each stop at their own result.

## Reading Paths

**Build something:** read First Runtime, Domains And Atomic Kits, then Composition And Recipes.

**Integrate a platform:** read Registries And Security, then Hosts, Providers, And Adapters.

**Use an agent:** read Composition And Recipes, then MCP Agent Workflow.

**Maintain Core:** read State, Lifecycle, And Idempotence, Testing And Proof, and Migrating to 0.0.8.

## The Non-Negotiable Boundary

A Core atom has one responsibility, is product-neutral, installs idempotently, owns explicit state, supports snapshot and reset, isolates nondeterminism, and has direct proof. If any requirement is unknown, the behavior remains outside Core until proved.

This fail-closed rule keeps Core small enough to understand and flexible enough to compose.

## Sources Of Truth

1. Domain manifest v2 records and the source they reference.
2. Generated catalog, package exports, ownership ledger, and registry hash.
3. This modular guide.
4. Migration and extraction ledgers.

Historical plans, generated run packets, and the retired ProtoKit repository are evidence. They do not override the active manifest catalog.
