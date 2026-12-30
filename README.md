# NexusEngine

**Monarch** is a deterministic engine for games and simulations. Run a single
calculation in JavaScript, connect operations in a `.nexus` file, or open an
interactive scene. Each uses the same runtime.

This is the **0.0.9 development branch**. The [package](package.json) still
declares **0.0.8**. Record both the checkout commit and the resolved package
when comparing behavior.

## Start Here

### Make a choice before the river rises

Use Git, Node.js 24 and npm for the examples. If you have the branch already,
start at `npm ci` in the repository root. The preview uses the included
development dependencies.

```bash
git clone --branch 0.0.9 --single-branch https://github.com/LuminaryLabs-Dev/NexusEngine.git
cd NexusEngine
npm ci --ignore-scripts --no-audit --no-fund
node bin/nexusengine.mjs open examples/kit-integration/Crossing.nexus
```

Open the printed local URL. You have 20 seconds to press **1** for the
bridge, **2** for the tunnel or **3** for the ledge. The bridge saves the
last villager. Press **R** or click **Reset**, then wait to see the flood
win. Stop the server with **Ctrl+C**.

**Change one binding.** Save a copy of [Crossing.nexus](examples/kit-integration/Crossing.nexus)
as `MyCrossing.nexus` in the repository root. Under `playback.bindings.targets`,
replace `"Digit1": "bridge"` with `"KeyB": "bridge"`. Run
`node bin/nexusengine.mjs open MyCrossing.nexus` and open the new URL. **B**
now picks the bridge. The other choices and deadline still work. Restart the
server after editing because it reads the document on startup.

**Prefer the terminal?** Run `node examples/kit-integration/adventure.mjs`.
Type `tunnel` and press Enter for the hidden landing, or enter `quit` to
cancel. Run the command again for another attempt. This host accepts target
names directly, so a browser key change leaves its controls intact.

### Compose a shared session

[Play.nexus](examples/portable/sequences/Play.nexus) combines movement,
inventory, objectives, checkpoints, doors and a timer. Supply your own
navigation graph or generate one with [District.nexus](examples/portable/District.nexus).
See the [game guide](docs/guide/chapters/18-playable-game.md#host-a-shared-sequence)
to connect players through the HTTP provider.

### Choose what to build

| Goal | Start here | First result |
| --- | --- | --- |
| Run a simulation | [Runtime and simulation](docs/guide/chapters/14-runtime-and-simulation.md) | Open a mill and follow its balance through one cycle |
| Connect a device | [Custom Kits](docs/guide/chapters/15-custom-kits.md) | Replace a gauge without changing its consumer |
| Reuse a calculation | [Factories and Sequences](docs/guide/chapters/16-nexus-factories.md) | Change one post height and measure the new grip |
| Make an asset | [Assets and effects](docs/guide/chapters/17-assets-and-effects.md) | Reopen a GLB or export a transparent particle strip |
| Build a game | [Playable game](docs/guide/chapters/18-playable-game.md) | Ring the bell, recover a saved attempt and finish Bellwake |

Start with any row. The [example files](examples/guide/monarch/README.md)
include setup for an independent project. For meshes, materials, rigs,
animation, persistence and the local Editor, see [Authoring](AUTHORING.md).

## Runtime

For a first result without a display, run `node examples/guide/basic-engine.mjs`
in the checkout. It prints `guide basic engine example ok` after checking
that one tick advances the frame by one. To try it in your own module,
save this as `first.mjs` in the same directory as `package.json` and run
`node first.mjs`. Expect `1`.

```js
import { createEngine } from "nexusengine";

const engine = createEngine();
const before = engine.clock.frame;
engine.tick(1 / 60);
console.log(engine.clock.frame - before);
```

The default engine installs Runtime Lifecycle, Realtime and Sequence.
[Register an object](docs/guide/engine-reference.md#runtime) to install
more behavior, or [find a domain by job](docs/guide/generated/domain-usage.md).

## Ownership

- A **Domain** groups a responsibility. Interaction owns the action of
  choosing a target. The game decides what the choice means.
- A **Kit** supplies behavior. Install the ones you need and their dependencies.
- A **Sequence** connects inputs, operations and results. In Crossing,
  three passages race a deadline. The winning step supplies `route`.
- A **factory** is a reusable composition. Supply different inputs to the
  same steps to produce different objects or decisions.

A `.nexus` document describes the work. Its host supplies the installed
operations, time, devices and permissions. See [Sequence](docs/sequence-production.md)
for binding syntax, nested definitions and replay. For another scene, run
`node bin/nexusengine.mjs open examples/kit-integration/VolcanicEruption.nexus`.

![NexusEngine runtime composition](docs/assets/brand/social-card.png)

## Build

The [Build domain](docs/guide/building/README.md) inspects a read-only
project and plans for the selected targets. Approve the exact plan before
building. Start with the [Bellwake static build](docs/guide/chapters/18-playable-game.md)
or the [native and hybrid host guide](docs/BUILD-NATIVE-HOST.md).

## Semantic Core

Open the [documentation index](docs/README.md) for contracts and migrations,
the [combined guide](docs/NexusEngine-Guide.md) or its [PDF](docs/NexusEngine-Guide.pdf).
The [engine reference](docs/guide/engine-reference.md) explains the boundary
between universal Core behavior, optional Kits and project rules.

### Composition And MCP

A valid plan identifies dependencies. Check the installed service before
calling it. [Composition and MCP](docs/guide/engine-reference.md#composition-and-mcp)
covers discovery, provider authorization and recovery.

### Physics queries

Find the [eleven public query imports and filters](docs/guide/chapters/11-migration-0.0.5.md#physics-queries-on-the-005-development-branch)
or follow the [first Physics runtime slice](docs/PHYSICS-FIRST-SLICE.md).

### Optional NexusGL rendering

The [Graphics Language Kit](docs/GRAPHICS-LANGUAGE.md) provides CPU rendering
through native or WASM execution. Core imports remain renderer-neutral.

### Configured scene runtime (optional)

Use the [configured scene Kit](kits/simulation/configured-scene-runtime-kit/README.md)
for platform motion, checkpoints, collection and standalone games.

## Migration

- [0.0.8 migration](docs/guide/chapters/11-migration.md)
- [Earlier import and Physics changes](docs/guide/chapters/11-migration-0.0.5.md)

### Restored Core Behaviors

The [restoration map](docs/migrations/restored-behaviors.md) links earlier
exports to current Kits, adapters and verification cases.

### 0.0.8 candidate

See the [release scope](RELEASE_0.0.8.md) and [Physics and Render examples](docs/guide/engine-reference.md#008-candidate)
for the capabilities and limits of the package baseline.

## Validation

Run `npm run guide:examples` for the basic engine, placement and composition
checks. A missing `three` import in the preview usually means the checkout
lacks development dependencies. Reinstall with the setup command above.
For a missing Kit operation, compare the [operation catalog](docs/generated/NEXUS-OPERATIONS.json)
with `engine.n.sequence.discoverOperations()` in the running host.

Before changing Core, read [Kit Ownership](docs/KIT-OWNERSHIP.md),
[AGENTS.md](AGENTS.md) and [Engine-backed development](.agent/development.md).
For release work, use [Current Architecture](docs/CURRENT-ARCHITECTURE.md),
[Operations](docs/OPERATIONS.md) and the [validation commands](docs/guide/engine-reference.md#validation).

## Project Status

The ESM package declares Node.js 18 or later. The API remains a release
candidate. Local checks carry no publication, deployment or device claim.
See [changelog](CHANGELOG.md), [security](SECURITY.md) and [MIT license](LICENSE).
