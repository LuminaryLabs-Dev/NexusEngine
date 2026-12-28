# Composition And Recipes

Composition turns semantic intent into a deterministic, reviewable installation order.

## Registry First

Core discovery starts from merged registry metadata generated from manifests. It never scans the filesystem at runtime. Imported registries may add identities but may not replace Core records or collide with an existing Domain path.

## Selection Inputs

A request may select:

- individual atomic Kit IDs
- Domain IDs, which select the Domain's public atoms
- recipe IDs, which select declared Domains and Kits
- a scoped composition tree
- per-Kit configuration and allowed statuses

The retired `bundles` request key is rejected. Use recipes for declarative composition.

## Validate Before Plan

Validation checks identity, dependencies, provider availability, status policy, cycles, and ordering without resolving executable code.

The runnable inspection example is `examples/guide/composition-inspection.mjs`.

```js
const validation = engine.n.composition.planning.validate({
  kits: ["object-placement-kit"]
});

if (!validation.ok) throw new Error("Composition is invalid");
```

## Plan

Planning adds required providers and returns a stable dependency order. MCP planning also asks the application host to preflight exact executable sources. Preflight is read-only.

## Recipe Ownership

A recipe is data. It can express a useful combination without creating a new state owner. Reusable optional recipes belong in a trusted Kit registry. Complete game recipes belong with the game.

Core includes six data-only recipes for proving the restored universal graph:

- `procedural-navigation`
- `terrain-character-traversal`
- `management-operations`
- `vehicle-rescue-logistics`
- `spatial-guidance`
- `hazard-pursuit`

These recipes select atoms and adapters; they do not contain authored levels,
economies, objectives, or tuning. Applications provide that data themselves.

## Apply

Apply requires the exact reviewed plan ID and explicit authorization. The controller resolves the same metadata, rejects drift, applies through the host, persists a receipt, and returns the original receipt on replay.

## Named inputs in 0.0.7

A document and a JavaScript definition use the same Sequence compiler. Inspect
`engine.n.sequence.discoverOperations()` for required ports, optional ports and
outputs. A calculation can also run through its direct JavaScript service with
Sequence omitted. The light below shares its intensity with any other step
bound to the same input. A caller may override the default without changing the document.

```json
{
  "id": "Lamp", "version": "1", "inputs": {"energy": "number"},
  "defaults": {"energy": 2},
  "steps": [{"id": "light", "use": "renderAmbientLight.evaluate",
    "bind": {"intensity": "input.energy", "color": {"value": "#ff9900"}}}],
  "outputs": {"radiance": "light.value"}
}
```

Use `event.targetId` in a scene action to supply the current interaction target.
The same binding syntax supports nested fields and items. Sequence owns data and
flow. Realtime delivers events, Schedule owns time and the installed kits own behavior.

## Portable projects in 0.0.8

Run Build against a directory with a package.json and a repository-relative
`nexusengineBuild.document`. Include every referenced file in the selected
project. Imported documents and JSON assets resolve from the root document
directory. The installed Sequence compiler resolves contracts, defaults, nested
bindings, ordering, dependencies and versions before target selection.

```js
import { createBuildDomain } from "nexusengine/domains/build";
const build = createBuildDomain();
const plan = await build.plan({
  project: "examples/portable",
  targets: ["web-static", "host-native"],
  profile: "native-preferred",
  options: { document: "Sandbox.nexus" }
});
if (plan.targets.every(target => target.status === "ready")) {
  const receipt = await build.apply(plan.id, plan.id);
  console.log(receipt.targets.map(t => t.destination));
}
```

The project also contains Adventure.nexus and Exploration.nexus. Open the web
output over HTTP on localhost. Use the arrows to move or set power, G to pick up
or place the beacon and Space to act. Save and Restore persist the local run.
Browser VR and AR require an available session provider and user activation.

### Execution boundaries

- Web builds bundle the installed factories selected by the document. Explicit
  `browserModules` entries can include additional public domain exports for
  presentation. An authored browser entry can call `globalThis.nexus.run(inputs)`
  or `open(options)`. Without a script entry the browser opens the session and
  emits `nexus-ready`. The player owns rendering and device permissions.
- A host build using `compatible` runs JavaScript. With `native-preferred`,
  eligible documents compile to Rust and the Node host serializes calls to the
  binary. Pass JSON overrides as the argument after `app/nexus-start.mjs`.
  Use `strict-native` to generate the standalone `nexus-native` program. Pass
  scalar overrides as `key=value` arguments. Use the JavaScript runtime for
  structured input overrides, live subscriptions, asynchronous operations and
  recording. Native code supports finite numbers, structured constants, arrays,
  selections, field reads and selected vector and transform math in Linear and
  All compositions. Every native application input needs a default. Each call
  returns the published values. The application owns state between calls.
- Browser, native host and XR presentation differ. Native host proofs run the
  document and print JSON. The optional `xr.inputs` map selects pressed, x, y,
  z or dt for authored scalar inputs. The `xr.position` output supplies a
  point in metres for stereo projection. The OpenXR provider requires OpenGL
  on Windows or OpenGL ES on Android. Pass `--ar` or the Android `ar` boolean
  for an advertised non-opaque blend mode. Opaque-only runtimes require
  the FB passthrough extension for AR. Android plane raycasts and placement
  require the trackables and raycast extensions and device permission. Native session validation
  without a headset is limited to package and contract checks.
- `nexus-dependencies.json` records document identity, local file hashes, kit
  and operation contracts, execution choice, packages and toolchain. Inspect
  `analysis.document.native.reason` on a fallback. Operation support in the
  inventory describes potential lowering. The complete linked plan determines
  target eligibility. Provider capabilities remain subject to availability.

### Streaming and tracking

Use `createAssetResidency` from `nexusengine/domains/asset` with a loader,
release callback and bounded concurrency. Pass `terrainRequests` from the
terrain domain to `transition`. A transition publishes a complete ordered set
after every requested load succeeds. Cancellation retains the previous set
and releases late arrivals. Pass the supplied signal to worker submissions.
Call `dispose` to release all remaining assets.

The XR rig exports `startWebXR` and `createXRSession`. The host supplies a rig,
an XR provider, layer factory, GL context and per-view renderer. Hit tests, world anchors, haptics and
CPU depth are independent features. Use `environmentOccludes` to compare a
view-space distance with an available depth sample. Anchor handles belong to
the session. Treat unavailable tracking as a temporary loss of location.
