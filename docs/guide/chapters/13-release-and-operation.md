# Release And Operating Model

Release proof is performed against committed, reproducible sources. Local-green evidence is necessary but is not the same as a release.

## Generated Truth

The Core catalog, package exports, ownership ledger, API reference, guide indexes, MCP chapter resources, and guide identify the same registry SHA-256. Generate mode writes them; check mode rejects drift.

## Required Gates

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run core:check
npm run ownership:generate
npm run migrations:check
npm run protokits:check
npm run guide:check
npm run guide:examples
npm test
npm run test:release
npm run boundaries:check
npm run docs:check
npm pack --dry-run --json
```

Consumer repositories must install the exact packed or committed Engine source. Local symlinks and sibling private imports invalidate clean-consumer proof.

## Candidate approval

The 0.0.7 policy derives checks from the catalog and assigns each historical
action a current owner. Pure calculations prove immutability. Stateful services
retain lifecycle proof. Keep hardware captures, cross-host results, hosted checks
and installed consumer evidence tied to the same source commit. Check release
readiness separately from regression. Freeze or promote only the exact
candidate approved by the maintainer.

## Outside This Guide Build

This documentation build does not push, publish, archive ProtoKits, mutate Google Drive, create a GitHub Release, publish npm, or create the numeric version branch. Each action has its own approval gate.
