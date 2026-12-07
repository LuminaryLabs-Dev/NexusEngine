# Comprehensive qualification (M07)

This is a read-only audit and regression entrypoint for the existing version
matrices, not a replacement agent controller, tracker or release publisher.
The 0.0.5 scope is pinned to e964a4dc6921053acd465468f47fdce00b6110de; the matrix blobs and all structural
IDs, acceptance text, package assignments, and dependency edges must match the
approved baseline. A scope change requires explicit approval and review of the
baseline policy. The matrix retains all seven Kit gates plus additional gates.

## Run from a full checkout

    npm run qualify:self-test
    npm run qualify:inventory
    npm run qualify:dependencies
    npm run qualify:coverage -- --out /absolute/new-evidence-directory
    npm run qualify:evidence -- --proof /absolute/evidence/proof.json
    npm run qualify:regression -- --out /absolute/new-regression-directory
    npm run qualify:release -- --proof /absolute/evidence/proof.json --out /absolute/new-release-directory

Use --version with an approved policy in the matching version directory for
later releases. Output directories must be new and outside the repository;
do not store credentials or machine-specific paths in version records.
Keep the full baseline Git history. The coverage command emits every atomic
requirement and all seven horizontal pass ID sets. The dependency command
emits deterministic package waves; ordering is not completion authorization.
Continue implementation in the existing Engine Agent task/session and retain
its run handoff. Use the existing matrix generator for status projections.

## Evidence

Historical completed states are reported separately from current qualification.
With no exact-candidate receipts all historical results require requalification.
A proof bundle is an external JSON object with sourceCommit, receipts and
releaseGates. Each receipt includes id, sourceCommit, exact acceptance string,
result (passed/failed/blocked), validator, reviewer, artifact (relative path)
and sha256. Its referenced JSON artifact must contain sourceCommit, validator,
execution: "actual", and requirements: [{id,acceptance,result}]. For a release
gate the exact acceptance key is its policy ID. A hash establishes file
identity, not truth. The named reviewer must independently check the source,
actual validator output, acceptance, execution environment, exact external
provider/consumer revisions and hardware evidence before accepting a receipt.
Do not label mock/fixture execution actual. No receipts are generated from
historical status, path presence or aggregate claims.

Every source commit invalidates previous current-candidate receipts. The
regression command checks clean full history, locked dependency installation,
existing source and package checks, test and graphics regressions, command
exit codes, SHA-256 log hashes, and unchanged tracked source. It reports but
does not automatically prove test edits safe; review is mandatory. It refuses
removed baseline exports and deleted tests. The legacy test:release runner
still covers 0.0.4; it is one regression, not 0.0.5 qualification.

The release command also requires every detailed/master record complete and
all policy gates, including actual Physics and Render providers, clean
consumer package and The Open Above, security, hosted checks and release
approval. The command never changes Git refs or publishes a package.
An evidence-ready result is not an independent attestation or publication.
Missing toolchains, devices, checkouts, or receipts remain blocked.

## Current M07 handoff

The prior M06 archive was recovered and checksums verified. Its 56-path
runtime overlay is NOT integrated: M06 explicitly recorded pushSafe=false
and full Engine proof blocked. GitHub DNS still failed in the execution
sandbox. The read-only qualification implementation is a separate safe
development increment. Do not blindly apply the old package.json hunk after
this commit; reconcile its validation aliases and inventory tooling.

Pinned full matrices: 74 master records, 3,343 detailed records, 67 packages,
461 Kits, 3,268 atomic requirements. Historical completion: 17 packages,
157 Kits and 1,099 requirements. No new current-candidate qualification is
claimed. Next: recover full source/history plus dependencies, reconcile the
M06 overlay and finish package waves with real per-requirement proof.

Do not change existing Actions or YAML. The active contract prohibits numeric
development branches. Preserve 0.0.4 and the unrelated .agent/target.md.
