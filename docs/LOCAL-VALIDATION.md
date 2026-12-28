# Local qualification for Nexus Engine 0.0.8

Four local reports are required for the same clean commit. The Engine verifies
them together. Windows PCVR and Android XR can use different build machines.
Headset evidence and release approval remain separate requirements.

## Source and prerequisites

Use a complete, clean Git checkout, with a locally committed candidate based on
the approved main commit. Record the baseline and candidate SHAs. Reject dirty,
shallow, skip-worktree and assume-unchanged checkouts. Use the package lock and
Node/npm versions required by the source. Install browser system libraries, Poppler tools,
and supported native build toolchains. The runner never accepts licenses or
provisions native SDKs automatically. Keep evidence outside all repositories.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm exec --offline -- playwright install chromium
npm run validate:physics
npm run validate:inventory
npm run validate:security -- --base origin/main
```

Run the full portable suite with a clean, separate Kits
checkout at its reviewed commit. Replace the placeholders with actual values.
The equivalent host inputs are `NEXUSENGINE_VALIDATION_KITS_ROOT` and `NEXUSENGINE_VALIDATION_KITS_SHA`. An evidence directory can be specified with `--report-dir` (must be a new
external directory with an existing parent). Without it, a unique temporary
external directory is created; copy the results to durable evidence storage.

```sh
npm run validate:workflow-parity -- --install --base origin/main --kits-root <kits-checkout> --kits-sha <kits-commit>
```

## Four required reports

Create an empty folder outside the repository. Run each command in a clean
checkout of the same commit with the committed lockfile bytes. Each output
directory must be new. Copy complete report directories from other hosts.

```sh
npm run validate:core -- --install --report-dir <reports>/core
npm run validate:object-shape -- --install --report-dir <reports>/object-shape
npm run validate:android-xr -- --install --report-dir <reports>/android-xr
npm run validate:pcvr -- --install --report-dir <reports>/pcvr
node scripts/check-release-inventory.mjs --local-reports <reports>
```

Core checks the generated records, qualification policy, tests, docs and
package contents. It exercises Camel in Node, WebKit and Firefox. With
`--install`, the browser tests use a copy of the clean Git index in the
report scratch directory. This keeps Playwright dependencies out of engine
source scans. Object shape covers mesh inputs and outputs, visual capture
and skinned geometry. Both XR builds require native package validation,
project integrity and a repeat build that reuses the artifact.

The final command checks the source, host, command list, exit codes, logs and
native proof files. A missing or failed report blocks acceptance. Review the
reports, then include the returned `reports` array in the `local-checks`
review artifact described below. Place the proof bundle at the report root
so relative capture paths resolve. Run the branch check with
`NEXUSENGINE_RELEASE_PROOF` set to this bundle.

```sh
node scripts/check-release-inventory.mjs --gates local-checks
```

The PCVR proof requires Windows. Android requires the actual SDK/NDK, Gradle,
JDK, Rust and target capabilities selected by the strict-native Build plan.
Reference toolchains include JDK 17, Gradle 8.10.2, Android platform 35,
build-tools 34.0.0, CMake 3.22.1, NDK 27.0.12077973, Rust 1.85.0 and
`aarch64-linux-android`. PCVR used Rust 1.85.0 with Windows MSVC. Verify the
current plan rather than assuming these historical pins are sufficient. Package
proof is not execution on a physical headset.

## Command hierarchy

| Command | Scope |
| --- | --- |
| `npm run validate` | Core, Physics, Render, integration, inventory and security; supply baseline and Kits inputs |
| `npm run validate:core` | Catalog, manifest contracts, ownership, legacy regressions, full smoke, docs, package dry run |
| `npm run validate:object-shape` | Mesh inputs and outputs, visual capture and skinned geometry |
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
| `npm run validate:workflow-parity` | Portable checks with a locked install and baseline comparison |
| `npm run validate:offline` | Exact source archives, Git bundle and optional dependency recovery |
| `npm run validate:release` | Review local reports from each host and run final release checks with `--install`, baseline and Kits identity |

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

## Candidate qualification

Run `npm run validate:inventory` to map the pinned historical actions onto
current responsibilities. The current version comes from the package. The
historical matrix remains readable by selecting its version explicitly.

On a clean checkout, supply an isolated Kits checkout at an exact commit.
The native constraint run uses the reviewed Bullet 3.25 archive, a C++ compiler
and CMake. Set `NEXUS_BULLET_ARCHIVE` and `NEXUSENGINE_VALIDATION_EVIDENCE` to
external paths. The physics command emits the native readback and its receipts.

```sh
node scripts/validate-external-kits.mjs "$KITS_ROOT" "$KITS_COMMIT" physics
npm run qualify:regression -- --version 0.0.8 --proof "$PROOF" --out "$NEW_REGRESSION_DIR"
npm run qualify:release -- --version 0.0.8 --proof "$PROOF" --out "$NEW_RELEASE_DIR"
```

Give the local validation runner a candidate bundle through
`NEXUSENGINE_RELEASE_PROOF`. Its JSON includes `sourceCommit`, `receipts` and
`releaseGates`. Each row declares the ID, acceptance, source commit, result,
validator, reviewer, relative artifact and SHA-256. Shared artifacts must
enumerate every covered ID, acceptance, result and exact kit membership.
Each capture requires a relative filename, hash, source commit, host and result.
The [reviewer](../scripts/release-evidence.mjs) defines measured workloads,
concrete providers, The Open Above, hardware, local reports and CPU/GPU proof.

### Freeze and test review

Use the existing release receipt format for `source-freeze` and
`test-change-review`. Each artifact includes a `decision` with a relative
`capture` path and its `sha256`. The captured JSON identifies the `gate`,
`sourceCommit`, `baselineCommit` and `version`. Review the clean, full Git
checkout. Keep captures and package archives outside it.

- For a freeze, record the Git `tree`, explicit `approved: true`, the actual
  `approvedBy` and `package` with the reviewed .tgz capture path and SHA-256.
  The checker compares the archive with a fresh npm pack dry run. Use the same
  npm version and file modes as the candidate build.
- For a test review, use the exact `changedTests` list from
  `npm run qualify:coverage -- --version 0.0.8`. Include root and domain suites.
  Record the same `reviewer` as the receipt and one row in `changes` per entry.
  Each row includes the exact `change` string, `coverageRetained: true` and a
  `reason` identifying the retained assertions or equivalent replacement.
  A missing review, duplicate, unresolved change or deleted test blocks release.
- A reviewer must read the changes and confirm the decisions. A passing
  receipt check cannot grant approval. Requalify after any source change.

The proposed desktop performance budget uses at least 120 measured samples per
workload, p95 at most 33.34 ms (one thirtieth of a second) and at most 64 MiB
retained growth after warmup. Physics, rendering and combined workloads must
identify the real provider and device. Maximum particle component error is
0.0001. Missing evidence remains open. Simulated input cannot qualify hardware.
Publication requires separate approval after the complete review.

### Reviewing services for 0.0.8

Use the inventory's `checks` by kit ID. Direct behavior, failure handling and
configuration isolation require observed results. A successful install or a
prepared binding does not prove execution. Stateful kits need cleanup plus
the reset and restoration behavior they declare. Exercise their public API,
including domain-specific recovery. Pure calculations use repeatability and
immutability checks. Keep platform devices, callbacks and persistent data
under the owning service's control.

A reviewed report may back several receipts. Include the exact source, validator,
actual execution marker and requirement rows described above. Use `files` to
list unique raw captures with their SHA-256 digests. Each entry in `services`
identifies a kit, its result and the captures for each observed assertion. For
example, the following portion records behavior and recovery separately.

```json
{
  "id": "example-kit",
  "result": "passed",
  "checks": {
    "direct": ["service.log"],
    "failure": ["service.log"],
    "isolation": ["two-instances.log"],
    "cleanup": ["lifetime.log"],
    "reset": ["lifetime.log"],
    "restore": ["lifetime.log"]
  }
}
```

Reuse captures only where the corresponding assertions ran. Inspect each
assertion and leave incomplete groups open. For composition, report bindings,
composition and invalidBinding. For service integration, report dependencies
and authority. The feature decision comes from the complete reviewed inventory.
Run `npm run qualify:self-test` to exercise the reviewer.

### Provider and consumer scope

The [candidate policy](../.agent/versions/0.0.8/qualification-policy.json) names
the checks expected for each provider under its release gate. The migration
ledger maps old kit labels to those gates. Never count a scope exclusion as
a successful implementation. Keep the six native constraint traces separate
from projected behavior. Each provider row needs a measured capture, version,
positive operation count, native execution, checks and either the external Kits
commit or the digest of its actual artifact. Use the same device identities
for OpenXR frame and interaction checks. Exercise Android XR and PCVR on
separate physical hosts. Package builds alone cannot prove tracking.

The consumer receipt records the exact isolated engine package digest, consumer
commit, dependency lock digest and actual external Kits commit when used.
Review motion, restart, replay, duplicate application, disconnection, public
API usage, player-visible output and the browser console. Use focused domain
evidence for behavior outside the game. A rendered comparison requires two
captures, approval of the reference, a metric, a tolerance and a measured
difference. Browser parity alone cannot approve an image.

Run the [Camel browser suite](../src/core-domains/camel/runtime/wasm/README.md)
with WebKit and Firefox on the candidate. Preserve the original failure and
report Node, native and real browser outcomes separately. Final release review
requires explicit approval of the exact source and its scope exclusions.
