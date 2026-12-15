# NexusEngine 0.0.5 Development Handoff

## Current authority and branch policy

The user-authorized development line is `0.0.5`, created from `main` at
`ab9870ee5497183e70c8605f3baaa22d9db5b3c9`. Keep `main` unchanged while work proceeds. Commit recovered
and subsequently validated milestones to `0.0.5`; prepare a pull request
targeting `main` only after stable qualification. This is a mutable
pre-release development candidate, not an immutable release or publication
approval. Preserve the unrelated `.agent/target.md`.

## Source and release status

- Milestone 03 source/evidence base: `e964a4dc6921053acd465468f47fdce00b6110de` (historical).
- Development branch `0.0.5` was created from `main` at `ab9870ee5497183e70c8605f3baaa22d9db5b3c9`.
- Package and runtime metadata identify the `0.0.5` development candidate. The regression runner retains its historical filename.
- Recorded master completion: 21 of 67, 46 remaining.
- Recorded atomic completion: 1,480 of 3,268, 1,788 remaining.
- Qualified Kit rows: 208 of 461. Constraints has 18 actions open.
- The historical 2026-10-27 hosted run 40434054848 passed its 137-smoke-test
  suite, including the existing Constraints suites. This is not current-SHA
  proof. Earlier Collider/Constraints strict-catalog failure records are
  historical, not current executable results.
- The old sanitized snapshot does not clear the current tree or candidate.

## M02 Core Solver, December 15

The [Core review](../../evidence/2026-12-15-m02-core/review.json) covers
91 of 91 Solver actions on `63322b368365db2320aa50613b60b9de3bb6d7f5`.
Three reviewers checked all seven gates on 13 Kits. The two composition
checks used a checked host running the installed Core solver. The same
package passed all documentation and consumer checks. The release policy,
acceptance text, provider requirements and dependency edges are unchanged.

The Solver rollup reports its own completed actions. Its master dependency
on Constraints remains open. M01 retains 213 of 231 actions. Native
cone-twist, spring, limit, motor, drive and automatic breaking still need
separate backend evidence. No native integration or release is approved.
The retirement of an external repository does not transfer those obligations
to Core or waive them.

## Historical work

The [earlier M01 and M02 review](../../evidence/2026-12-15-m01-m02/review.json)
records the previous 85 Solver passes and native limitations.

## Historical scoped Constraints repair

A regression in the portable axis/quaternion normalization was reproduced on
the pinned base: normalizing a normalized value could change its components,
which threatened exact-value comparison and serialized receipt replay. The
candidate preserves values within a documented unit-length tolerance of four
machine epsilons. Source-bound Node descriptor tests and the new deterministic
normalization regression passed in the recovered exact module closure. See
`.agent/evidence/2026-12-05-physics-constraints-normalization/validation.json` for scope and
blob identities.

## Earlier installed development evidence

Engine `646420c47ffe02d90fadfa7a47f1f742a1c89c69` produced package SHA-256
`ef55a4e68a5c91d144a4914ed4d310faeb4a9e54114257560dd8a80196f277b9`.
Run `node scripts/validate-clean-consumer.mjs` to reproduce the installed suites.
The following scopes apply to this package only.

- Constraints passed descriptors, normalization, registry, integration and
  public imports. All 12 Kits installed. Formal review of the 84 requirements
  and full provider support remain open.
- Contact and Geometry passed witness, sensor, mesh and deformation tests.
  Solver passed 12,000 gravity ticks against fixed contact rows. This covers
  translational response. Angular dynamics, articulation and contact
  regeneration during a step need additional work.
- With Three.js 0.186.1, 547 package paths loaded. The 510 original paths
  retained all 4,948 exported names. Browser imports need the Three peer.
- Kits `d824620b77da9a30e1b7d8dd49304bc172da1d47` passed 12 Rapier
  tests including 1,200-tick replay and rollback. The Render suites ran
  against mock devices. Both installations used the package digest above.
- Using the earlier Engine build `4c05928f`, a disposable copy of The Open Above `467fcf2046a92aed4134ea98266c10d854e52f01`
  needed its Three.js dependency raised from 0.165.0 and local game changes.
  Chromium with SwiftShader exercised public mesh creation for 70,400
  triangles, Engine stepping and terrain response, pause and restart.
  The forced drop exposed an obstructed view and HUD overlap at 640 by 360.
  The shipped game and hardware remain unqualified.

See `.agent/findings-audit.json` under `productionFollowup` for the 461 Kit
identity comparisons, 84 Constraints requirements, 145 regression entries
and 34 passing historical release tests. Run the external provider command
from `b3bea10a` or later. The same package passed 100 Rapier resets and 60
ticks of staged replay. A fresh adapter attached directly at an advanced
step rejected the next tick. Restore a full host checkpoint before cutover.

## Next qualification

Reproduce from a clean checkout. Review changed baseline tests. Confirm the
domain contract owners at the Physics and Render roots and the shader schema
owner in Render Contracts against the corresponding matrix groups. Complete
the missing provider support and cross-host runs. Recheck the existing
release policy with reviewers before promotion, since it includes checks
that require published artifacts. Keep those checks mandatory.

The hosted-to-local replacement candidate is documented in
[Local validation](../../../docs/LOCAL-VALIDATION.md). Preserve existing hosted
requirements and definitions until the replacement command groups have passed
against the exact candidate and the authorized cutover is validated. Concrete
provider, native-device, benchmark, and The Open Above proofs remain required.

No immutable release or publication is approved by this record.
