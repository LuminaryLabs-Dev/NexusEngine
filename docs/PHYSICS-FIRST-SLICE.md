# Physics first-slice Core changes

Core supports a [portable coupled solver](migrations/0.0.5-physics-solver.md)
on the existing Engine clock. Choose one solver for each set of bodies.
The original external rendering example used this sequence.

```text
engine.tick(1/60)
  -> existing Simulation transaction
  -> explicitly registered external Physics participant
  -> physicsBodyRegistry.commitStep(...)
  -> Spatial physicsTransform descriptors
  -> physicsStep.commitFrame(...)
  -> successful tick receipt
  -> external host renders the committed transforms
```

## Existing owners, extended APIs

`engine.n.physicsBodyRegistry.commitStep({stepId, updates})` validates an output
batch before one registry write. Each update identifies `bodyId`, its
`expectedRevision`, complete `pose` and `velocity`, explicit `sleeping` and
`idleSeconds`, and `consumeImpulses`. The only retained streaming retry is the
latest request and receipt. An identical latest retry is a no-op; conflicting,
stale or out-of-order steps fail. Existing authored operation receipts are not
removed. Snapshots retain the streaming sequence and current bodies.

`engine.n.physicsStep.commitFrame(command)` accepts the existing typed
completion fields only for the installed, ready provider and exact next step.
It retains the current frame and identical-retry receipt without growing a
per-tick command history. It rejects a pending separate step request.

`engine.registerTickCheckpoint({id,capture,restore})` explicitly enlists a
synchronous external state owner. When checkpoints are installed, the existing
ECS `world.atomic` transaction covers setter-based tick changes. On failure,
registered closures/providers, clock/revision/last-commit identity, and query
membership restore together. Register and unregister only while idle. No new
simulation loop or renderer is installed by this API.

`engine.getTickSnapshot()` and `engine.loadTickSnapshot(snapshot)` expose
validated idle-only clock/commit state for host snapshot composition. They do
not claim to snapshot arbitrary game state. Realtime exposes the same methods.

## Repairs

The body sleep normalizer now accepts valid static bodies while continuing to
reject a dynamic sleeping body whose `allowSleep` is false. ECS movement uses
component setters, collision pairs reread state changed by prior responses, and
large journal rollback no longer exceeds a function argument limit.

## Proof

Run `npm run validate:physics` to exercise the Core registry, constraints,
contacts, solver and rollback. The [Core benchmark](migrations/0.0.5-physics-solver.md#core-qualification)
uses the installed Engine without an external adapter. Historical external
rendering evidence is separate.

## Limits and remaining gates

Tick transactions cover setters and explicitly enlisted owners, not arbitrary
in-place mutations, unregistered closures, active sequence internals, already
observed external effects, network calls, or pixels. Render after a successful
tick and provide explicit checkpoint policies for other mutable owners.

The supported Rapier snapshot includes separately labeled backend-native state;
that section is not a portable Core snapshot. Direct provider calls require the
host transaction contract. The first view consumes Spatial plus the existing
Render frame schema; it does not claim all unfinished Render execution packages.

The unchanged baseline failed strict `n:authoring:create` proof and the
IndexedDB provider Core ownership boundary. These failures remain recorded and
are not waived. The existing development `--allow-pending` catalog generation
was used to refresh affected manifests; strict release checks still fail.
Advanced Physics, full canonical provider migration, GPU/XR, The Open Above,
MCP release proof, full generated documentation reconciliation and remaining
0.0.5 packages are not completed by this milestone.

## Checked provider path

The [runtime provider contract](migrations/0.0.5-physics-contracts.md#checked-runtime-provider)
adds an opt-in boundary around a host-supplied backend. Core checks ownership,
sequencing, reaction measurements and contact transitions. The external adapter
still schedules the transaction and the backend still owns native resources.

For a separate backend, run the reusable `tests/providers/physics-runtime.mjs`
fixtures against an installed, revision-pinned provider and packed Engine.
Capture memory, reaction, rollback and whole-host timing evidence for that
specific backend. Core qualification cannot establish those results.
