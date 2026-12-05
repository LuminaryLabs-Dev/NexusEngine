# Physics Constraints qualification preflight

## Starting state

The run starts from `e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e` on `main`. The package remains at `0.0.4`; no release version is assigned.

## Findings

- The four Physics Constraints test scripts are already present and are included in `tests/run-all.mjs`.
- The full runner places strict catalogue validation before those tests.
- The main CI workflow calls `npm run core:check` before `npm test`, so the unproven Constraints package prevents the focused tests from executing in that workflow.
- Historical September receipts show successful direct runs, but they do not pin a complete dependency snapshot for the current main SHA.
- The constraints source, manifests, aggregate exports, and package subpaths are present. The dedicated `docs/migrations/0.0.5-physics-constraints.md` is missing.
- Constraints owns portable descriptors and registry lifecycle; solver/provider execution and automatic cross-domain body deletion coordination remain outside this package.

## Change in this commit

- Add `scripts/test-physics-constraints.mjs`, which executes the four existing tests in separate Node processes and stops on the first nonzero exit.
- Add `npm run test:physics:constraints`.
- Make `npm run core:check` run the focused tests before the strict catalogue check.
- Do not alter the catalogue gate, test cases, version strings, lockfile, GitHub Actions, or release records.

## Validation state

The runner's syntax, process ordering, and exit propagation were tested in an isolated sandbox harness with four temporary fixture scripts. This is runner-mechanics evidence only; it is not a claim that the repository's four Physics Constraints tests passed.

Current-main repository test results remain pending the push-triggered CI run. The strict catalogue check is expected to remain blocked until the Constraints package's proof actions are reconciled.

## Protected state

Draft PR #4, `.agent/target.md`, all GitHub Actions definitions, and release publication remain untouched.
