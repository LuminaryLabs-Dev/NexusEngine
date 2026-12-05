# Physics Constraints qualification evidence audit

## Corrected assessment

The normal `NexusEngine Tests` workflow does not stop before the Constraints tests. The previous assumption that the standard `core:check` step blocked `npm test` was incorrect.

GitHub Actions run [40434054848](https://github.com/LuminaryLabs-Dev/NexusEngine/actions/runs/40434054848), tested SHA `71d48721f71da501dda30533364640bb61e4bc32`, completed successfully on 2026-10-27:

- `npm run core:check`: passed
- `npm run core:contracts`: passed
- ownership, ProtoKit, migration and release-manifest checks: passed
- `npm test`: passed, **137 smoke tests**
- `npm run test:release`: passed
- boundaries, docs and `npm pack --dry-run`: passed

The four Constraints tests were included in `tests/run-all.mjs` in that run:
- `core-physics-constraints-descriptors.mjs`
- `core-physics-constraints-registry.mjs`
- `core-physics-constraints-integration.mjs`
- `core-physics-constraints-public.mjs`

## Source comparison

The tested commit is 23 commits behind the starting main SHA `e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e`.

The comparison found:
- No intervening changes under `src/core-domains/physics/`.
- No intervening changes to the four Constraints test files or their fixture.
- The four Constraints entries remain in the full test runner.
- The package name, version, relevant Physics exports, dependencies, devDependencies and peerDependencies are unchanged.
- The test runner's other changes add two Android toolchain/package tests.

This is strong source-equivalent evidence for the Constraints tests, but it is not a fresh CI run on the exact starting main SHA. No workflow run was returned for that SHA or for the temporary preflight commit.

## Correction to the temporary change

Commit `0beb2490b0df36b40bd94badf64b699829ee5d22` temporarily added a focused runner and changed `core:check` based on the incorrect CI-order diagnosis. The successful CI evidence proves this extra preflight is unnecessary. This corrective commit restores the original `package.json` from the starting main SHA and removes `scripts/test-physics-constraints.mjs`. The isolated harness result is retained only as runner-mechanics evidence, not repository test evidence.

## Actual 0.0.5 blocker

The 0.0.5 package-proof gate is separate from the normal CI workflow.

The master matrix records 17 of 67 packages complete and 50 pending. Physics Constraints has 84 pending atomic actions: seven qualification gates for each of its 12 Kits.

The implementation is present:
- 12 Kits and their manifests
- aggregate domain exports and individual package subpaths
- descriptor normalizers and registry lifecycle
- a detailed Constraints contract
- four tests included in the full test suite

The source review has not identified a reproducible implementation failure. Do not rewrite the registry or normalizers without one.

A concrete documentation gap remains: `docs/migrations/0.0.5-physics-constraints.md` is missing. Existing migration records cover the other promoted Physics packages.

The package deliberately does not own solver/provider execution or automatic cross-domain body-removal coordination. Those remain later Physics integration/provider responsibilities.

## Release status

- Package version remains `0.0.4`.
- The passing `test:release` command used `tests/release-0.0.4-run-all.mjs`; it is not 0.0.5 release qualification.
- No release was published.
- GitHub Actions, draft PR #4 and `.agent/target.md` remain untouched.

## Next implementation work

1. Add the missing Constraints migration guide, clearly identifying it as a 0.0.5 candidate and not a published release.
2. Map the existing code, manifests, exports, tests and documentation to the 84 per-Kit actions without promoting unsupported claims.
3. Complete clean-consumer/package integrity proof.
4. Reconcile the stale readiness, handoff, failure record, checklist and matrix.
5. Continue with Physics Integration/Solver, Render, external provider qualification, consumer integration and release acceptance.
