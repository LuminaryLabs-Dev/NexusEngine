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
- Package metadata and historical release test remain at `0.0.4`.
- Recorded master completion: 17 of 67; 50 pending.
- Recorded atomic completion: 1,099 of 3,268; 2,169 pending.
- Qualified Kit rows: 157 of 461. Constraints: 84 actions pending.
- The historical 2026-10-27 hosted run 40434054848 passed its 137-smoke-test
  suite, including the existing Constraints suites. This is not current-SHA
  proof. Earlier Collider/Constraints strict-catalog failure records are
  historical, not current executable results.
- The old sanitized snapshot does not clear the current tree or candidate.

## Latest scoped Constraints repair

A regression in the portable axis/quaternion normalization was reproduced on
the pinned base: normalizing a normalized value could change its components,
which threatened exact-value comparison and serialized receipt replay. The
candidate preserves values within a documented unit-length tolerance of four
machine epsilons. Source-bound Node descriptor tests and the new deterministic
normalization regression passed in the recovered exact module closure. See
`.agent/evidence/2026-12-05-physics-constraints-normalization/validation.json` for scope and
blob identities. The installed-registry regression is authored, not executed;
complete registry, composition, package, consumer and publish-safety gates
remain pending. No detailed action has been promoted on partial evidence.

## Next qualification

Recover an exact complete checkout. Apply and test the publish-safety fix and
local validation infrastructure. Run the complete source and history scan;
preserve original historical evidence. Resolve actual findings before pushing.
Run all Constraints tests, clean installed-package and composition/MCP proof.
Promote only individually evidenced matrix actions and regenerate projections.
Continue Contact, Queries, Geometry, Lighting, Pipeline, Camera and shared
contract/ownership as dependencies allow.

The hosted-to-local replacement candidate is documented in
[Local validation](../../../docs/LOCAL-VALIDATION.md). Preserve existing hosted
requirements and definitions until the replacement command groups have passed
against the exact candidate and the authorized cutover is validated. Concrete
provider, native-device, benchmark, and The Open Above proofs remain required.

No immutable release or publication is approved by this record.
