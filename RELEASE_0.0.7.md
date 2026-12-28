# Nexus Engine 0.0.7 candidate

## Composition

Open a document with `await createEngine().open(source)`. Construct, simulate,
render and interact using the installed domain services and a generic host.
The viewer uses the same document loader as local JavaScript. All eight
integrated examples include their own settings. Reusable assets and external
definitions may still be referenced.

## Migration

- Replace an ordered argument array with named `bind` entries from
  `sequence.discoverOperations()`. Direct method signatures and structured
  Authoring commands remain available.
- From the engine checkout, run `node scripts/migrate-nexus-document.mjs old.nexus [profile.json] > migrated.nexus`
  on a copy. Use a different output path. Dynamic lists require explicit
  `sequence.read` bindings. Review those references before linting and recording.
- Replace implicit payload keys with `event.field`. Use `input.field` for a
  supplied action input. Literal values and nested record and array bindings work in both.
- Read capability metadata before using a state lifecycle. Pure services retain
  configuration and direct calls. Remove calls to unsupported mutation, reset and
  snapshot methods on calculations. Preserve the configuration from old saves.
  Stateful services still validate snapshot identity. Only reviewed exact lock
  pairs may authorize a prior receipt, and reproduction must verify the output.
- Request GPU compute explicitly. Treat a missing provider as an error.
  CPU operation remains available without a compute provider.

## Release

The [candidate policy](.agent/versions/0.0.7/qualification-policy.json) sets scope.
See [validation](docs/LOCAL-VALIDATION.md) and [Sequence](docs/sequence-production.md).
Missing local checks, native builds, device tests or consumer results hold release. Promotion requires
separate approval for the exact qualified source. No dependency pin changes are required.

Freeze approval binds the exact source tree and package. Review changed
tests in each domain as well as the main suite using the
[decision format](docs/LOCAL-VALIDATION.md#freeze-and-test-review).

### Scope for approval

- Service evidence follows the kit manifest. Reuse the same capture when it
  proves several responsibilities. Verify each assertion independently.
- Measure Rapier and native Bullet constraints, headless rendering and
  Three.js with WebGL2. OpenXR requires Android XR and PCVR device evidence.
- The pinned Kits package has no PhysX provider. Approval must explicitly
  acknowledge that this version makes no PhysX support claim.
- The Camel browser artifact now coalesces temporary locals after Asyncify.
  The Rust interpreter, host permissions and continuation semantics stay intact.
