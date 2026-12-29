# NexusEngine Documentation

This page is the active documentation router.

## Start with a job

On the `0.0.9` development branch the package and book still identify `0.0.8`.
Use the [root quick start](../README.md#start-here) for the first interactive scene.
With dependencies installed, the commands below run from the checkout root.
For exercises that write files, use a [temporary project](../examples/guide/monarch/README.md#work-outside-the-checkout).

| Job | Run or inspect first | Expected result | Continue if needed |
| --- | --- | --- | --- |
| [078 · Run a simulation](guide/chapters/14-runtime-and-simulation.md) | `node examples/guide/monarch/mill078.mjs` | Cash moves from 20 to 17 and back. A balance of 4 leaves the mill closed. | [Time and recovery](guide/chapters/05-state-lifecycle-idempotence.md) |
| [079 · Connect a device](guide/chapters/15-custom-kits.md) | `node examples/guide/monarch/read079.mjs` | A replacement gauge closes a 0.25 m gap. | [Hosts and adapters](guide/chapters/09-hosts-providers-adapters.md) |
| [080 · Reuse a factory](guide/chapters/16-nexus-factories.md) | `node examples/guide/monarch/garden.mjs` | Two post instances have different grip heights. | [Sequence ports, flow and recovery](sequence-production.md) |
| [089 · Make an asset](guide/chapters/17-assets-and-effects.md) | `node examples/guide/monarch/089-pose.mjs` | The hand reaches the grip halfway through the movement. | [Editable source and export](../AUTHORING.md) |
| [092 · Build a game](guide/chapters/18-playable-game.md) | `node examples/guide/monarch/first092.mjs` | One ring advances the ferry and changes the clear side. | [Keyboard, restore and delivery](guide/chapters/18-playable-game.md#play-and-restore) |

The numbers identify the corresponding engineering guides. Each route works on
its own. A post from 080 can become a GLB in 089. Its reopened grip can then
replace the default measurement in 092. A mill or particle export can finish
without a game. Keep game-specific choices in the project.

## Find the owner of a capability

1. Search the [domain directory](guide/generated/domain-usage.md) by task or exact
   address. A domain README includes a runnable exercise or a link to its family's exercise.
2. Try `node examples/guide/domain.mjs n:object:placement object-placement-kit`.
   Trace a missing `object:descriptor-contract` to its provider in the
   [placement exercise](guide/chapters/14-runtime-and-simulation.md#place-one-object-twice).
3. Follow [required and optional tokens](guide/generated/dependency-table.md),
   check the [package exports](generated/PACKAGE-EXPORTS.json) and compare
   [operation ports](generated/NEXUS-OPERATIONS.json) with the installed host.
   A registered Kit may still need a device or service binding.

For an existing integration, the [engine reference](guide/engine-reference.md)
retains the original API walkthroughs and version-specific technical notes.
For a broken example, start with its command, inputs and first observed mismatch.
Use the [testing guide](guide/chapters/10-testing-and-proof.md) to choose the next check.

## Learn NexusEngine

1. [NexusEngine Guide](NexusEngine-Guide.md): canonical combined book.
2. [NexusEngine Guide PDF](NexusEngine-Guide.pdf): generated reading copy.
3. [Current Architecture](CURRENT-ARCHITECTURE.md): live package and ownership shape.
4. [Kit Ownership](KIT-OWNERSHIP.md): Core admission and repository boundary.
5. [Build Domain](guide/building/README.md): project-immutable multi-target builds.
6. [Operations](OPERATIONS.md): validation, packaging, and release evidence.
7. [Contributing](../CONTRIBUTING.md): change and evidence workflow.
8. [Security](../SECURITY.md): trust boundaries and reporting limits.
9. [Visual Identity](VISUAL-IDENTITY.md): reusable repository assets.

The modular source for the guide is `guide/book.json` plus
`guide/chapters/*.md`. Generated guide files are not edited directly.

- [Local validation](LOCAL-VALIDATION.md): candidate local command hierarchy and hosted-validation migration.

## Contracts

- [Domain Addressability](DOMAIN-ADDRESSABILITY.md)
- [Kit Metadata Contract](KIT-METADATA-CONTRACT.md)
- [Generated Core API Reference](generated/API-REFERENCE.md)
- [Generated Domain Catalog](generated/CORE-CATALOG.json)
- [Generated Build API](generated/BUILD-API.md)
- [Generated Build Targets](generated/BUILD-TARGETS.md)
- [Experiment Workflow](how-to-experiment.md)
- [Visual Target Review](visual-target-review.md)
- [Authoring Harnesses](authoring-harnesses.md): Design, Art, Interaction, Craft and Agent Loop steps.

## Migration

- [Migrating to 0.0.8](guide/chapters/11-migration.md)
- [0.0.8 release scope](../RELEASE_0.0.8.md)

### Historical migration references

- [0.0.5 Render Contract Foundation](migrations/0.0.5-render-contracts.md)
- [0.0.5 Render Lifecycle](migrations/0.0.5-render-lifecycle.md)
- [0.0.5 Render Device](migrations/0.0.5-render-device.md)
- [0.0.5 Render Resource](migrations/0.0.5-render-resource.md)
- [0.0.5 Render Buffer](migrations/0.0.5-render-buffer.md)
- [0.0.5 Render Texture](migrations/0.0.5-render-texture.md)
- [0.0.5 Render Shader](migrations/0.0.5-render-shader.md)
- [0.0.5 Render Material](migrations/0.0.5-render-material.md)
- [0.0.5 Physics Integration](migrations/0.0.5-physics-integration.md)
- [0.0.5 Physics Execution](migrations/0.0.5-physics-execution.md)
- [0.0.5 Physics Determinism](migrations/0.0.5-physics-determinism.md)
- [0.0.5 Physics Recovery](migrations/0.0.5-physics-recovery.md)
- [0.0.5 Physics Articulation](migrations/0.0.5-physics-articulation.md)
- [0.0.5 Physics Provider](migrations/0.0.5-physics-provider.md)
- [0.0.5 Physics Diagnostics](migrations/0.0.5-physics-diagnostics.md)
- [0.0.5 Physics Contract Foundation](migrations/0.0.5-physics-contracts.md)
- [0.0.5 Physics Lifecycle Cutover](migrations/0.0.5-physics-lifecycle.md)
- [0.0.5 Physics Material Domain](migrations/0.0.5-physics-material.md)
- [0.0.5 Physics World Domain](migrations/0.0.5-physics-world.md)
- [0.0.5 Physics Contact](migrations/0.0.5-physics-contact.md)
- [0.0.5 Physics Surfaces](migrations/0.0.5-physics-surfaces.md)
- [0.0.5 Physics Constraints (development candidate)](migrations/0.0.5-physics-constraints.md)
- [0.0.5 Coupled Physics Solver](migrations/0.0.5-physics-solver.md)
- [Migration to 0.0.5](guide/chapters/11-migration-0.0.5.md)
- [Restored Behaviors](migrations/restored-behaviors.md)
- [Root Module Dispositions](migrations/root-module-dispositions.md)
- [Archived restoration audit](https://github.com/LuminaryLabs-Dev/NexusEngine/blob/0.0.5/.agent/archive/0.0.4/docs/audits/0.0.4-post-restoration-core-candidate-audit.md)
- [Frozen ProtoKit Extraction](protokit-extraction/README.md)
- [Retired ProtoKit Workflow](how-to-protokit.md)
- [Historical Documentation](legacy/README.md)

## Generated Truth

The catalog, package export map, ownership ledger, API reference, guide
appendices, MCP chapter resources, and release manifest are generated. Run
their check modes rather than editing generated files.

Suggestion inventories and historical evidence do not establish ownership or
override current source, manifests, tests, and this router.

## Maintain the practical guides

- Edit a [chapter source](guide/chapters/) and register new chapters in
  [book.json](guide/book.json). The book generator also updates the HTML,
  chapter metadata and MCP reading resources. Render the PDF from the same sources.
- Write a root exercise in [domain-usage.json](guide/domain-usage.json). Use an
  existing, runnable checkout example. Supply the starting task, action, observable
  result, likely failure and next domain. Keep the manifest authoritative for API facts.
- The Core generator owns the root domain pages. On child pages it owns only
  the marked block. Keep hand-written material outside those markers. For a
  new address, use its real source folder or package entry. An address without
  a separate owner gets an anchor in the nearest parent page.
- The checkout supplies the tests and examples linked from the guides. For a
  packaged consumer copy the lesson files with [these instructions](../examples/guide/monarch/README.md).
  Confirm the resolved import before comparing it to the checkout.

For a documentation change, from the checkout root with dependencies installed,
regenerate in order. PDF rendering needs Playwright Chromium or a compatible
browser specified by `NEXUS_CHROMIUM_EXECUTABLE`. PDF checks need Poppler tools.

```sh
npm run core:generate
npm run guide:pdf
npm run core:check
npm run guide:examples
node scripts/check-guide-examples.mjs
npm run docs:check
```

When an operation contract changes, refresh the operation catalog using
`npm run nexus:generate` before regenerating the domain pages. Inspect the diff.
A prose edit should leave registry hashes, Kit exports and engine behavior
unchanged. The example checks cover headless results. For a browser or device
claim, repeat the interaction on that target and record the observed result.
