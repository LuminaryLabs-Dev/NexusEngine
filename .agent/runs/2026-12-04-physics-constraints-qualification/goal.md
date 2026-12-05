# Physics Constraints qualification preflight

## Baseline

- Repository: `LuminaryLabs-Dev/NexusEngine`
- Branch: `main`
- Starting SHA: `e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e`
- Package version: `0.0.4` (must remain unchanged)
- Release target: qualify the existing 0.0.5 development state; do not publish.

## Goal

Run the four existing Physics Constraints test suites on the current main source before the strict core-catalogue gate, without weakening or bypassing that gate.

## Authorized scope

- Add an explicit `test:physics:constraints` npm script.
- Make `core:check` execute that focused test script before the strict catalogue check.
- Preserve all existing test files and release records.
- Record current-main CI evidence and continue only from observed results.

## Acceptance

1. Each existing test runs in its own Node process and a nonzero exit stops the runner.
2. `npm run core:check` executes the four focused suites before `generate-core-catalog.mjs --check`.
3. The push-triggered CI log records the four test results against the resulting main SHA.
4. The strict catalogue gate remains fail-closed while the Constraints package is unproven.
5. No version bump, release publication, GitHub Actions edit, PR #4 change, or unrelated target-file change occurs.

## Next work after this preflight

- Inspect the exact CI output.
- Repair only failures reproduced by the focused tests.
- Complete the missing Constraints migration documentation.
- Reconcile per-Kit evidence and package readiness only after validation.
- Continue through the remaining Physics, Render, provider, integration, consumer, and release gates.
