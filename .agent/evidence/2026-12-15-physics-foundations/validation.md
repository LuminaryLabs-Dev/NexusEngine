# M01 Physics Foundations · 2026-12-15

The 0.0.5 development change starts at 0c393ff8. The tested Git trees are
`316010e2ea129b47d054b14a44ecb7f048f964ba` (src) and
`2a0446f8618ccd178f86adb3a5f0844621faf7e7` (tests).

## Observed evidence

- The focused Node run passed all 25 files. Repeat with
  `node --test --test-concurrency=3 tests/core-domains/core-physics*.mjs tests/core-domains/core-surface-frame-scene.mjs tests/core-kits/core-physics-provider-smoke.mjs`.
- Detection retained six distinct overlapping pairs across 24 permutations.
  Contact rejected contradictory frames and isolated normalized data.
  Surface tests cover fractional edges and zero drag. Constraint tests
  exercise the existing registry and solver, including failure recovery.
- Run `tests/core-domains/core-physics-foundations-integration.mjs` from a
  consumer with the packed engine installed. All 33 public factories,
  lifecycle checks and MCP lookups passed. The prescribed traversal uses
  existing APIs at 120 Hz for 600 ticks. Restoring tick 300 and reversing
  registration reproduced digest
  `38a7fe48bb7dc8135aacc127774038f06b4431e2d6484799c6563eb33031a841`.
  Coupled world stepping remains M02 work.
- NexusEngine-Kits d824620b77da9a30e1b7d8dd49304bc172da1d47 with
  Rapier 0.19.0 passed 12 tests in tests/physics/runtime-smoke.mjs.
  An isolated copy resolved the installed engine explicitly because the
  provider declares a 0.0.4 peer. Normal peer installation remains open.
  A separate probe verified sync, removal and restoration for fixed,
  hinge, ball-socket and distance joints. Slider, cone-twist, spring,
  drive, limit, motor and automatic break policies were rejected atomically.
  Rejection establishes a capability boundary and leaves native support open.

## Qualification

All scope IDs and acceptance strings match feature-matrix.jsonl and
membership matches master-matrix.jsonl. Contact has 84 actions, Constraints
84 and Surfaces 63. All 231 remain pending independent review and
current-commit receipts under QUALIFICATION.md. Preserve existing credit.
The baseline release runner also reported catalog.js drift outside M01.
