# Local qualification and hosted-validation cutover (development candidate)

This is a candidate replacement for hosted validation, not evidence that the
replacement, engine release or native providers have passed. Keep the existing
hosted requirements and workflows until the exact-source replacement proof is
complete. No command here pushes, publishes, or deploys a release.

## Source and prerequisites

Use a complete, clean Git checkout, with a locally committed candidate based on
the approved main commit. Record the baseline and candidate SHAs. Reject dirty,
shallow, skip-worktree and assume-unchanged checkouts. Use the package lock and
Node/npm versions required by the source; Node 24 was used by the general hosted
suite. Install pinned Chromium and required system libraries, Poppler tools,
and supported native build toolchains. The runner never accepts licenses or
provisions native SDKs automatically. Keep evidence outside all repositories.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm exec --offline -- playwright install chromium
npm run validate:physics
npm run validate:inventory
npm run validate:security -- --base origin/main
```

Run the full portable/hosted-replacement suite with a clean, separate Kits
checkout at its reviewed commit. Replace the placeholders with actual values.
The equivalent host inputs are `NEXUSENGINE_VALIDATION_KITS_ROOT` and `NEXUSENGINE_VALIDATION_KITS_SHA`. An evidence directory can be specified with `--report-dir` (must be a new
external directory with an existing parent). Without it, a unique temporary
external directory is created; copy the results to durable evidence storage.

```sh
npm run validate:workflow-parity -- --install --base origin/main --kits-root <kits-checkout> --kits-sha <kits-commit>
npm run validate:android-xr -- --install
npm run validate:pcvr -- --install
```

The PCVR proof requires Windows. Android requires the actual SDK/NDK, Gradle,
JDK, Rust and target capabilities selected by the strict-native Build plan.
Former hosted reference versions: JDK 17, Gradle 8.10.2, Android platform 35,
build-tools 34.0.0, CMake 3.22.1, NDK 27.0.12077973, Rust 1.85.0 and
`aarch64-linux-android`. PCVR used Rust 1.85.0 with Windows MSVC. Verify the
current plan rather than assuming these historical pins are sufficient. Package
proof is not execution on a physical headset.

## Command hierarchy

| Command | Scope |
| --- | --- |
| `npm run validate` | Core, Physics, Render, integration, inventory and security; supply baseline and Kits inputs |
| `npm run validate:core` | Catalog, manifest contracts, ownership, legacy regressions, full smoke, docs, package dry run |
| `npm run validate:physics` | Existing portable Physics suites, Constraints and five-package public/boundary proofs |
| `npm run validate:render` | Render contracts, GPU ownership, provider mock-device checks and graphics runtime/browser |
| `npm run validate:integration` | Compute, authoring, domain integration and object-shape tests |
| `npm run validate:providers` | Existing provider contract test and explicit pending full provider gate |
| `npm run validate:consumer` | Clean packaged Constraints consumer; full The Open Above gate remains pending |
| `npm run validate:build` | Existing source/native host Build checks |
| `npm run validate:android-xr` | Strict native Android package proof |
| `npm run validate:pcvr` | Strict native Windows PCVR package proof |
| `npm run validate:performance` | Existing scene and graphics benchmarks; full empirical acceptance pending |
| `npm run validate:security` | Sanitizer regressions and full tree/introduced-history scan |
| `npm run validate:inventory` | Canonical matrix IDs, dependencies, cycles, counts and graph export |
| `npm run validate:workflow-parity` | Candidate replacement for existing hosted checks; additional native and offline receipts required |
| `npm run validate:offline` | Exact source archives, Git bundle and optional dependency recovery |
| `npm run validate:release` | All groups and fail-closed final release gates; requires `--install`, baseline and Kits identity |

Every runner receipt records the source commit/tree and lock hash, environment,
commands, elapsed times, exit codes, logs and log SHA-256. Missing inputs are
blocked; failed subprocesses remain failures. Dependent checks skipped after
failed dependency installation never pass. Changes to tracked source during
validation fail the run. Evidence scratch directories retain temporary visual
captures; native proof artifacts remain in the external state directory.
A green fixture test proves the validation harness, not the Engine.

## External provider and offline proof

The old GPU unified-frame test and backend-specific execution moved to the
NexusEngine-Kits repository. The external harness packs the exact Engine
candidate, extracts the pinned Kits revision into a disposable workspace,
re-resolves its temporary Engine dependency to the tarball, uses a generated
lock and clean install, verifies installed integrity, and invokes the existing
`test:gpu` command. It does not modify or push the supporting checkout. The
Render fixtures use mock devices. The providers group runs the pinned Kits
`test:physics` command in its own clean installation. To isolate that check,
run `node scripts/validate-external-kits.mjs <kits-root> <kits-sha> physics`.
The Rapier check restores a checkpoint on an isolated host, rejects a
damaged checkpoint and compares 60 further ticks after 100 reset cycles.
Keep the live host until the replacement has restored its full clock, Core
and provider state. Attaching a fresh step-zero provider to an advanced
Engine without restoring its state fails on the next tick.
Keep the concrete provider qualification gate open until actual provider proof.

To recreate the former offline workspace, supply three exact complete local
checkouts and an external new directory:

```sh
npm run validate:offline -- --engine <engine-root> <engine-sha> --kits <kits-root> <kits-sha> --editor <editor-root> <editor-sha> --output <external-directory> --include-dependencies
```

The source-only mode produces source archives, SHA files, a verified Git bundle
and checksums. The dependency mode additionally performs locked Engine install
and archives dependencies, plus a verification workspace with Three.js 0.180.0
and Rapier 0.19.0 (the former offline job's pins). These archives are host-specific;
retain the generated lock, exact tool versions and hashes. A source-only receipt
cannot qualify the dependency recovery requirement.

## Cutover and release boundary

The 13 inspected workflows contain no Pages deployment. Before removal, prove
portable workflow parity, exact native Android and PCVR package receipts and
full offline recovery against the same candidate. Inspect current branch
protection/rulesets and required checks. Keep historical runs and existing refs.
The former one-time promotion/reconciliation jobs must not be copied as new
validation logic: their fixed 17/67 projection and expected Constraints
catalog failure are historical. Retain strict catalog, generated-drift,
backend-boundary and behavioral tests instead.

After the authorized cutover, the release policy must require reproducible
local or approved external evidence against the exact candidate; the hosted
requirements may be removed only when the replacement is verified. Do not
lower the publish-safety gate. Revalidate the changed source and introduced
history before integrating the cutover commit.

The 0.0.4 release runner is a historical regression, not a sufficient 0.0.5
release test. Full release acceptance still needs all 67 work packages, all
3,268 atomic actions, 461 Kit rows, actual provider/device and consumer proof,
representative empirical benchmarks, generated documentation, and exact
approval. The current runner deliberately fails closed on missing full provider,
consumer, performance and cross-host acceptance integrations. Implement those
proof paths before treating the release command as a completed qualification
system. No blocked result may be promoted by editing the matrix or policy.
