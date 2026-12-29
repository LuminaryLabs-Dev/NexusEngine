# Engine reference

[Run your first scene](../../README.md#start-here) or return to the
[documentation index](../README.md). These notes preserve the technical
details of the 0.0.8 package on the 0.0.9 development branch. Use the
installed package and actual provider results for your project.

To preview the particle example from the checkout root, run
`node bin/nexusengine.mjs open examples/kit-integration/VolcanicEruption.nexus`
and open the printed address. See [native compositions](../sequence-production.md#integrated-references)
for the other seven examples and the JavaScript API.

NexusEngine is the reusable deterministic Core runtime and isolated build system
for games and simulations. Runtime Core contains only atomic, idempotent,
product-neutral behavior. The Build domain (`n:build`) owns build-time compilers, toolchains,
targets, artifacts, and proof without entering the application runtime graph.

## Physics queries

The [historical query migration table](../guide/chapters/11-migration-0.0.5.md#physics-queries-on-the-005-development-branch)
lists the eleven public imports, request fields, filtering rules and MCP
discovery route. Run `node tests/core-domains/core-physics-queries.mjs`
to verify the local or installed public APIs.

## Optional NexusGL rendering

Use the bundled [Graphics Language Kit](../GRAPHICS-LANGUAGE.md) for CPU rendering through native or WASM execution and controlled renderer handover. The optional bundle provides resident meshes, atomic updates, bounded frame ownership and opt-in host pacing. The [measurement commands](../GRAPHICS-LANGUAGE.md#measurements-and-artifact-checks) document its performance policy. It installs through one optional entry. Ordinary Core imports stay renderer-neutral.

## Ownership

| Location | Responsibility |
| --- | --- |
| NexusEngine | Universal contracts, atomic Core behavior and build-time `n:build` tooling |
| NexusEngine-Kits or another trusted registry | Reusable optional, niche, genre, provider and runtime-platform behavior |
| Experiment and game repositories | Complete games, recipes, presets, authored content, UI and product behavior |

Follow [AGENTS.md](../../AGENTS.md) and [Engine-backed development](../../.agent/development.md)
for repository work. Engine task and session state plus validation reports
replace the retired Editor completion tracker.

Unknown or unproven behavior stays outside Core. Tests may use minimal niche
fixtures only to prove named generic Core invariants.

## Runtime

Each JavaScript block in this reference stands alone. Save it as an
`.mjs` file at the checkout root and run it with Node.js. If you are using
a different project, [install the packed consumer](../../examples/guide/monarch/README.md)
there first. Setup and configuration calls are silent unless a block
explicitly prints a result.

`createEngine()` installs only the manifest-backed Runtime Lifecycle, Realtime,
and Sequence atoms by default.

```js
import { createEngine } from "nexusengine";

const engine = createEngine();
engine.tick(1 / 60);
```

To register a crate, install the Object domain from its public package entry.

```js
import { createEngine } from "nexusengine";
import { createObjectDomain } from "nexusengine/domains/object";

const engine = createEngine({ kits: createObjectDomain() });
const crate = engine.n.object.register({
  id: "crate",
  objectType: "prop",
  bounds: { min: [-1, 0, -1], max: [1, 2, 1] }
});
console.log(crate.id);
```

Expect `crate`. The registry holds its descriptor. To place an instance,
run `node examples/guide/object-placement.mjs` in the checkout. A visible
crate also needs a view.

Universal behavior is installed explicitly from Core semantic subpaths.
Optional niche, genre, provider, and platform behavior comes from an approved
external registry package. Complete games consume Core and optional Kits.
Neither package exports games.

## Build

Projects remain read-only. Build staging, caches, toolchains, receipts, and
default artifacts live under `~/.nexusengine`.

From the checkout root, replace `./my-project` with a real project path.
Inspect the inputs, then plan for the targets you intend to build.

```bash
node bin/nexusengine.mjs inspect ./my-project
node bin/nexusengine.mjs plan ./my-project --target web-live --target web-static
```

If you only need `web-static`, request a separate plan. Review its entry,
capabilities, target status and ID before proceeding.

```bash
node bin/nexusengine.mjs plan ./my-project --target web-static
```

After reviewing and approving that exact single-target plan, set `PLAN` to
its full `sha256:` ID in your shell. Build with the matching target set.

```bash
node bin/nexusengine.mjs build ./my-project --target web-static --approve-plan "$PLAN"
```

The installed `nexusengine` CLI accepts the same arguments. For a complete
input project, use the [Bellwake build](chapters/18-playable-game.md).

Repeated `--target` flags form one sorted target set. Dependencies are retrieved
from exact verified upstream records only when selected. Native package proof
requires the real selected toolchain and target validator; runtime and headset
execution are reported separately.

## Semantic Core

Every Core implementation belongs to one manifest under
`src/core-domains/<semantic-domain>/`. The generated catalog, package exports,
ownership ledger, API reference, guide indexes, and MCP records derive from
those manifests. There is no transitional Core Kit source tree or hardcoded
Core catalog.

## 0.0.8 candidate

The following capability summary describes the scope and verification
boundaries recorded for the 0.0.8 candidate. For a specific operation,
consult its [current domain](generated/domain-usage.md) and installed Kit.

[Release scope](../../RELEASE_0.0.8.md) covers domain-owned operations, optional
Sequence, self-contained documents, particle compute and provider qualification.
Direct JavaScript services remain available. Consult the
[operation catalog](../generated/NEXUS-OPERATIONS.json) for each installed input.

### Physics contracts

The [first Physics runtime slice](../PHYSICS-FIRST-SLICE.md) connects existing
Core state owners to an external executable provider and Three.js view.
The engine uses `n:physics` and `n:render` as canonical Core
domains. Physics currently owns strict portable contracts plus explicit
installation, startup, step, shutdown, reset, and snapshot lifecycle atoms.
It also owns physical material identity, friction, restitution, SI density,
surface classification, deterministic pair-combine policy, and portable
Physics worlds with gravity, force, physical wind, time-scale, and simulation
region records. Authored weather, Runtime clocks, bodies, colliders, collision
detection, solving, queries, concrete providers, and the final
`n:simulation:physics` cutover remain separate evidence-gated packages.

### Render contracts

Render currently owns the strict portable execution boundary, including provider
obligations plus resource, frame, resolved-pass, shader-interface, and event
records. Its lifecycle atoms track provider installation identity, startup,
shutdown, reset, portable snapshots, and recovery without retaining or
executing provider code. Its Device atoms own portable device identity,
feature and limit negotiation, capability profiles, semantic memory budgets,
logical queue receipts, device acquisition state, loss records, and read-only
diagnostics. Its Resource atoms own exact execution-resource identities,
references, portable residency state, Device Memory claims, integrity proofs,
semantic cache records, and explicit provider upload and release receipts.
Its Buffer atoms own portable logical Buffer descriptors, explicit field
layouts, typed Vertex, Index, Uniform, Storage, Instance, and Indirect views,
and bounded update requests with exact provider receipts. Buffer records refer
to Resource identities and Device queue submissions. They do not retain source
bytes, allocate GPU memory, map buffers, or submit backend commands.
Its Texture atoms own portable formats, exact logical Texture records, 2D,
Cube, Array, color-target, depth, and shadow views, contiguous mip plans,
Buffer-backed stream requests, and proven subresource residency. Texture
records refer to exact Resource identities, staging Buffers, mip content, and
Device queue receipts. They do not decode images, own materials or authored
shadow policy, allocate GPU textures, generate mips, execute attachments, or
evict provider resources.
Its Shader atoms own portable language capabilities, immutable source and
include lineage, single-stage modules, linked program topology, deterministic
variants and bounded permutations, logical compile state, normalized provider
reflection, and semantic links to resident `shader-program` Resources. The
existing `shader-schema-kit` remains the single interface-schema owner under
`n:render:contracts`. Providers still own preprocessing, parsing, compilation,
linking, binary artifacts, GPU programs, backend reflection, and repair.
Its Material atoms own exact portable Shader-slot association, typed parameter
sets, resident Texture-view and sampler bindings, complete instances, Shader
variants, current composition validation, and resident semantic cache lineage.
Required Texture resource and subresource residency is rechecked during every
current resolution, so eviction invalidates dependent validation and cache use
without mutating Material state. Providers still own GPU bind groups, sampler
objects, uploads, handles, binding commands, execution, and repair.
Presentation remains the owner of visual meaning and semantic render graphs.
Host remains the owner of platform surface capabilities.
Concrete GPU handles, allocation, queue execution, WebGL, Three.js, native,
and OpenXR providers remain external evidence-gated packages.

### Record a world with uniform gravity

Supply a fixture provider receipt and define steel and an Earth gravity
field. The receipt represents the provider's answer for this example.

```js
import { createEngine } from "nexusengine";
import { createPhysicsContractsDomain } from "nexusengine/domains/physics/contracts";
import { createPhysicsLifecycleDomain } from "nexusengine/domains/physics/lifecycle";
import { createPhysicsMaterialDomain } from "nexusengine/domains/physics/material";
import { createPhysicsWorldDomain } from "nexusengine/domains/physics/world";

const engine = createEngine({
  kits: [
    ...createPhysicsContractsDomain(),
    ...createPhysicsLifecycleDomain(),
    ...createPhysicsMaterialDomain(),
    ...createPhysicsWorldDomain()
  ]
});

engine.n.physicsInstallation.install({
  operationId: "physics:install:1",
  providerId: "my-provider"
});

engine.n.physicsStartup.begin({ operationId: "physics:start:begin:1" });
engine.n.physicsStartup.complete({
  operationId: "physics:start:complete:1",
  providerReceipt: { providerId: "my-provider", ready: true }
});

engine.n.physicsMaterial.defineMaterial({
  operationId: "material:define:steel",
  material: {
    id: "steel",
    friction: { staticCoefficient: 0.7, dynamicCoefficient: 0.5 },
    restitution: { coefficient: 0.2 },
    density: { kilogramsPerCubicMeter: 7850 },
    surface: { surfaceType: "metal", tags: ["solid"] }
  }
});

engine.n.physicsGravityField.defineField({
  operationId: "gravity:define:earth",
  field: { id: "gravity:earth", kind: "uniform", vector: [0, -9.81, 0] }
});

engine.n.physicsWorld.defineWorld({
  operationId: "physics-world:define:main",
  world: { id: "world:main", gravityFieldIds: ["gravity:earth"] }
});
```

### Describe a renderer and its limits

Install the contract Kits, then register a rendering capability and
a profile with an 8192-pixel maximum 2D texture dimension. For an older
checkout that used `createRenderMaterialDomain` from
`nexusengine/domains/render/material`, the current public entry is
`createMaterialDomain` from [Material](../../src/core-domains/material/README.md).

```js
import { createEngine } from "nexusengine";
import { createRenderContractsDomain } from "nexusengine/domains/render/contracts";
import { createRenderLifecycleDomain } from "nexusengine/domains/render/lifecycle";
import { createRenderDeviceDomain } from "nexusengine/domains/render/device";
import { createRenderResourceDomain } from "nexusengine/domains/render/resource";
import { createRenderBufferDomain } from "nexusengine/domains/render/buffer";
import { createRenderTextureDomain } from "nexusengine/domains/render/texture";
import { createRenderShaderDomain } from "nexusengine/domains/render/shader";
import { createMaterialDomain } from "nexusengine/domains/material";

const renderEngine = createEngine({
  kits: [
    ...createRenderContractsDomain(),
    ...createRenderLifecycleDomain(),
    ...createRenderDeviceDomain(),
    ...createRenderResourceDomain(),
    ...createRenderBufferDomain(),
    ...createRenderTextureDomain(),
    ...createRenderShaderDomain(),
    ...createMaterialDomain()
  ]
});
renderEngine.n.renderInstallation.install({
  operationId: "render:install:1",
  providerId: "my-render-provider",
  providerVersion: "1.0.0"
});
renderEngine.n.renderDeviceFeatures.defineFeature({
  operationId: "render:feature:rendering",
  feature: { featureId: "rendering", category: "rendering" }
});
renderEngine.n.renderDeviceLimits.defineProfile({
  operationId: "render:limits:default",
  profile: {
    limitProfileId: "limits:default",
    limits: { maxTextureDimension2D: 8192 }
  }
});
```

These Core packages validate provider-facing records and lifecycle receipts.
They do not create a surface, invoke a provider, allocate GPU resources,
execute a queue, compile shaders, or render a frame.

## Restored Core Behaviors

Core restores the reusable semantics from 26 removed source modules as 27
manifest-owned atoms. The historical World Physics module is intentionally
split into World Contact and Soft Respawn. Navigation, terrain, water, spatial
scale, motion, economy, operations, requests, hazards, progression, and the
other restored behaviors are available only through generated semantic
subpaths. None return as root exports.

Nine optional adapter Kits connect otherwise independent atoms, and six
composition recipes describe useful combinations without creating hidden state
owners. See the [restored behavior migration](../migrations/restored-behaviors.md)
for exact old exports, corrected defects, new imports, adapters, and proof.

## Composition And MCP

Core Composition inspects Domains and atoms and produces deterministic plans.

```js
import { createEngine } from "nexusengine";
import { createCompositionDomain } from "nexusengine/domains/composition";

const engine = createEngine({ kits: createCompositionDomain() });
const result = engine.n.composition.planning.validate({
  kits: ["object-placement-kit"]
});
console.log(result.ok, result.order);
```

Expect `true` and the object registry before placement. To exercise the
installed pair, return to the [runtime example](#runtime).

MCP is opt-in. A host installs `nexusengine/domains/mcp`, registers approved
providers, resolves immutable trusted sources, supplies transactional
snapshot/restore behavior, and requires exact-plan approval for mutation. An
applied runtime continues when MCP disconnects.

## Migration

Use the [0.0.8 migration guide](../guide/chapters/11-migration.md) and
[restored behavior reference](../migrations/restored-behaviors.md).
The [0.0.5 migration guide](../guide/chapters/11-migration-0.0.5.md) records the earlier import and physics changes.

## Validation

This is the maintainer workflow from the checkout root. The
`ownership:generate` and `release:manifest` steps write generated records.
Run them only when refreshing those records. Use `npm run release:manifest:check`
to inspect the release manifest without refreshing it. For a smaller
first pass, run `npm run guide:examples` after setup.

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run core:check
npm run core:contracts
npm run ownership:generate
npm run protokits:check
npm run migrations:check
npm run release:manifest
npm test
npm run test:release
npm run boundaries:check
npm run docs:check
npm pack --dry-run --json
```

See [Operations](../OPERATIONS.md) for expected evidence.

## Project Status

- The package metadata declares `0.0.8` and ESM on Node.js 18 or later.
- The API remains a release candidate under active verification.
- The package carries the [MIT license](../../LICENSE).
- Local validation makes no claim of npm publication, a Git tag, a GitHub
  Release, a deployment or an immutable `0.0.8` branch.

See [CHANGELOG.md](../../CHANGELOG.md), [RELEASE_0.0.8.md](../../RELEASE_0.0.8.md), and
[Security](../../SECURITY.md) for current boundaries.

For native and hybrid host builds see the [Build host guide](../BUILD-NATIVE-HOST.md).

### Configured scene runtime (optional)

Use `nexusengine/kits/simulation/configured-scene-runtime` for Engine-owned configured scene play, platform motion/carry, checkpoints, collection and completion. Its `/project`, `/browser`, `/export` and `/composition` public entries support portable projects and standalone static games without Studio. The browser host uses the optional Three.js peer outside Core. Studio remains an authoring/export consumer. See [Kit API and ownership](../../kits/simulation/configured-scene-runtime-kit/README.md).
