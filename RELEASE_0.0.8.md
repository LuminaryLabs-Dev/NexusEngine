# Nexus Engine 0.0.8 development candidate

## Consolidated candidate

Build brings the checked scalar compiler, native application compiler,
numeric XR frame ABI and target profiles into the existing kits. A supported
calculation does not imply an entire operation runs natively.
See [Build](docs/BUILD-NATIVE-HOST.md) for entry points and limitations.

The existing OpenXR host accepts independent hands, haptics and authored
frame buffers alongside the shared document renderer. Geometry supports up to 256
independent edge pairs per dissolve. Project history and persistence reuse
stored data while retaining edit and recovery controls.

This is a development candidate. Use its local reports for regression, native
package and clean installation evidence. Windows PCVR and physical headset
behavior require separate evidence. Prior results apply to their recorded source.

The 0.0.7 JavaScript and Sequence APIs remain available. This branch adds
portable document builds, bounded asset transitions and XR session support.
Local automation, package integrity, external provider qualification, physical
devices and release approval are independent results. Preserve the frozen
0.0.7 source, package and qualification evidence for rollback.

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
  selections, field reads and statically resolved calculations through typed service implementations in Linear and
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


### Build inspection

See [automatic lowering](docs/BUILD-NATIVE-HOST.md) for supported function
contracts and provider selection. The generated operation catalog includes
implementation fingerprints, native function dependencies and reasons for
runtime execution. An operation classification describes eligibility.
Only a complete target build and execution comparison establish parity.
