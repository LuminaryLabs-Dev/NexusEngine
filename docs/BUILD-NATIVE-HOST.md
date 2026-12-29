# Native and hybrid host builds

## Native application, frame and device selection

Build retains the operation graph for shared calculations. Checked scalar
functions can use bounded control flow and propagate errors through the host
ABI. Use the JavaScript AST service, `kitIr.application`, `rustLowering.application`
or `applicationBundle` and the same Rust writer for application-level compilation.
Supply materialized dependencies matching the closed source manifest.
Preserve diagnostics for unsupported behavior.

For numeric OpenXR frames, declare a native module with `nexusFrame` and a
declared `nexusengineBuild.xrScene` mesh asset or use the resource ABI. The
runtime supplies frame time, left and right input, persistent state, vertex
data and haptics. The resource ABI also supports resizing and texture data.
Compiled documents retain the existing shared scene and mixed execution paths.

`build.services.targetRegistry.listDeviceProfiles()` returns declarations.
Pass `options.deviceProfiles` as an array for a single target or as a map of
target IDs to profile arrays. The plan records selected profiles, architecture,
capabilities, packaging and integrity. Android packages use the selected
device list. A model match is identity evidence only. Capability declarations
and successful packaging do not establish physical device support.

The `host-native` target proves application execution on the build machine. It
extends `n:build:compile`, `n:build:toolchain`, and `n:build:target`. It is not an
Android, XR, Flatpak, or redistributable Node runtime package.

## Resolution

Use the existing Build MCP tools: `build_inspect`, `build_plan`, `build_apply`,
`build_receipt_get`, `build_job_get`, and `build_cancel`. Application runtime
compositions must not import the Build domain.

## Automatic lowering

Build follows named imports, local helper calls and the installed implementations
of operations selected by Sequence. Authoritative sources remain with their
domain. Project source is parsed without running it. Whole-function replacement requires a verified
installed export. TypeScript, JSDoc, input contracts and typed expressions supply
types. Build follows static dependencies from the registered kit source.
Methods, factory closures and helper calls can retain their owning runtime
while arithmetic inside their bodies uses a guarded numeric binding. A numeric project can also explicitly select
the existing `nexusBuildMode = "native"` profile.

Build shares a typed calculation graph between documents and JavaScript.
Immutable expressions, local constants, arithmetic, supported Math functions,
comparisons, choices, XYZ records and numeric array map, filter and reduction
become Rust. Each function identity includes its dependencies, types, defaults
and body. Calling the same implementation through another service reuses its
compiled symbol. For example, segment length uses subtraction, length, squared
length and dot product, ending in scalar arithmetic and square root.

Under `native-preferred` the desktop host can accelerate individual arithmetic
expressions in effectful JavaScript. Non-numeric arguments retain the original
expression. A typed single-buffer sum loop can use one synchronous Float64Array
call for the entire reduction. Ordinary arrays retain their own iteration.
The host copies numeric data and never lends object handles to Rust.

For mixed documents, Build can bind eligible installed service calculations
to native exports while Sequence owns invocation, events, cancellation and
restoration. Runtime ABI emits a signature per calculation. Arguments can
include flattened vectors and quaternions. Record fields and indexed entries are
read in JavaScript, in order. A failed guard resumes from the captured prefix.
Local scalar updates can become immutable Rust locals. An unresolved call,
external write or suspension stays in its original execution context.

The operation inventory distinguishes complete native implementations from
mixed candidates and retained runtime operations. Source sites are counted once
per module and offset. A calculation key identifies reusable typed arithmetic.
A candidate is not execution evidence. Inspect target groups and the package
before reporting acceleration. A project with a missing WebAssembly toolchain
continues to use browser JavaScript. With the compiler installed, native-preferred
web builds package the selected Rust code as inline WebAssembly.

Native OpenXR frames use the existing position and scalar input mappings.
A native-preferred mixed frame can run a self-contained Sequence in QuickJS
with bindings to the compiled Rust library. Each frame must settle through
bounded local jobs and return finite XYZ values. Documents needing external
waits, playback or an additional host entry require their runtime provider.
Strict native rejects interpreted frames. A successful package does not
establish headset behavior.

## Provider selection

Target kits declare versioned capability bindings and their dependencies.
Build combines these contracts with detected effects, document requirements
and the optional `nexusengineBuild.capabilities` array. Each entry is a
capability string or an object with `capability` and `version` strings.
Only installed target implementations qualify. Missing, conflicting or
incompatible requests block the affected target. Source names cannot select
executable libraries. The plan and receipt identify selected providers.

The host supports Rust and embedded Node. Browser targets use browser APIs,
WebGL and WebXR. Android XR uses OpenXR with OpenGL ES. PCVR uses OpenXR
with OpenGL. Browser APIs and physical device support still need runtime
availability. External physics solvers and uninstalled hardware services
require real target bindings. Public calculations such as contact projection
do not imply device access.

## Toolchain compatibility

`toolchainDiscovery.selectCpp()` syntax-checks the required interface using an
argument array and bounded input, without shell evaluation. It tries `CXX`
when configured, then `c++`. The selected compiler, version, probe hash, and
attempts are included in the plan. It does not install compilers implicitly.

Embedded Node requires a shared `libnode` and development headers from the
same installed Node build. The prefix defaults to the current Node installation;
set `NEXUS_NODE_PREFIX` if necessary. The library and header hashes are checked
again after approval. The process entry shim uses Node's public `Start`
signature without importing unused V8 C++ templates. The generated addon uses
Node-API headers. This avoids the observed Apple compiler incompatibility with
unneeded V8 templates while still probing the interface actually compiled.

Generated Rust crates include an empty `[workspace]`. Host Cargo invocations
use an explicit target directory. Parent Cargo workspaces and target-directory
settings therefore do not redirect these outputs into an application checkout.

The validated host is Apple Silicon macOS. Other hosts require their own
execution evidence. A missing or incompatible toolchain produces a blocker.
Android Node execution is not enabled by a successful Mac proof.

## Profiles and artifacts

`native-preferred` allows declared Node fallback. The generated JavaScript
facades and native bindings use the same compiler export records and numeric
ABI description. Original compiled module logic is replaced with a facade;
only fallback modules keep JavaScript execution.

`strict-native` rejects interpreted groups. A native-only host application
needs a numeric entry contract in `package.json`:

```json
{
  "type": "module",
  "module": "math.mjs",
  "nexusengineBuild": {
    "nativeEntry": {"export": "multiply", "arguments": [6, 7]}
  }
}
```

For that supported entry, the artifact contains an executable Rust program
without a Node host or JavaScript runtime. The numeric entry rejects nonfinite
results. Hybrid artifacts embed Node through its shared library and include
explicit host requirements. They are marked `redistributable: false` because
the complete Node native-library closure is not assembled.

## Recovery and validation

Reviewed plans, job status, and receipts are persisted. Reapplying after a
service restart reconstructs the plan and checks its exact hash and source
fingerprint. Restored snapshots retain the existing inspection-only semantics.
Concurrent applies within one Build service share one active execution.
Independent processes must use separate state roots; a cross-process job lease
is not implemented.

Cancellation terminates the active host process group and preserves completed
artifacts. A service restart reports unfinished jobs as interrupted. Cached
artifacts are rechecked for integrity before reuse. The receipt separates host
execution from device validation.

Run:

```sh
npm run test:build:host-native
node src/core-domains/build/tests/native-lowering.mjs
node src/core-domains/build/tests/full-build-loop.mjs
node src/core-domains/build/tests/mcp-build.mjs
node src/core-domains/build/tests/multi-target.mjs
```

The host proof covers generated Rust/Node calls, actual Node crypto and
promises, cyclic module identity, numeric argument validation, compiler
fallback, parent Cargo configuration, strict-native rejection, a Rust-only
entry, source mutation rejection, exact MCP authorization, restart recovery,
and cancellation. Host proof does not establish Vulkan/OpenXR rendering,
hand tracking, management services, or kiosk enforcement.

### Desktop scene presentation

For a document with `graphics`, host builds include a separate `nexus-view.mjs`
entry and the bundled NexusGL artifact inventory. The existing CLI still prints
the Sequence result. From a built host directory run

```sh
node nexus-view.mjs '{}' frame.rgba
node nexus-view.mjs '{"held":true,"x":0.2,"y":0.6,"z":-1.4}' --window
```

The first command saves 800 by 600 RGBA8 pixels and prints frame metadata.
The second uses the macOS arm64 window host. The viewer requires Node and
runs the selected packaged executable for its outputs. Strict native execution
of `nexus-native` itself keeps its existing Rust-only contract. The viewer
selects native NexusGL on supported hosts and the included WASM provider
elsewhere. Import `createViewer` for repeated renders and dispose its session
after use. Vulkan and Metal backends are outside this version.
