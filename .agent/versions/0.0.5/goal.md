# NexusEngine 0.0.5 Physics And Render Goal

> Use the existing `0.0.5` branch for development under `contract.json`.
> Keep `main` unchanged. Release promotion requires approval of the exact commit.
> See `readiness.json` for the active package and outstanding evidence.

Deliver canonical `n:physics` and `n:render` Core domains, deterministic
Physics, actual rendered frames, clean provider composition, and The Open Above
proving visible physics-driven gameplay from exact committed dependencies.
Publish approved release commit `A` as immutable `origin/0.0.5`, then retain
`main` as the active development line for progress toward `0.0.6`. The frozen
branch must pass fresh Git HTTPS and jsDelivr `@0.0.5` import proof.

The master matrix controls execution order. The detailed matrix remains the
authority for individual requirements, evidence, status, and history.

The active execution order is source-first. The isolated bulk implementation
pass has attempted every remaining dependency-ordered feature without claiming
proof. Each following turn now reviews, integrates, and repairs a bounded set
iteratively until all detailed requirements are observed and validated.

```txt
all dependency-ready source packages
-> completed isolated bulk candidate pass across remaining features
-> implemented-awaiting-review state only
-> iterative contract and ownership review
-> iterative direct and lifecycle repair
-> iterative composition and provider repair
-> iterative documentation, package, browser, and consumer repair
-> independent detailed-node promotion from observed evidence
-> regenerated master projection
-> repeat review until every package is complete
```

During the source-first phase, tests may be authored but are not executed and
no package is promoted to completed. A package becomes complete only during the
review phase after its required checks pass. Bulk generation never authorizes
repository mutation outside the active branch, matrix completion, push,
publication, or protected-ref changes.

## Current iteration

The [December 13 audit](reconciliation.md) reconciles 49 pending packages against Engine 85bac075. The delivery snapshot below predates current validation. Of its six integrated groups, Body, Shape, Collider and Render Surface now have recorded completion. Constraints and Camera remain pending. Use the current detailed matrix for decisions.

## Historical bulk pass

- Bulk source campaign: 40 package candidates, 36 boundary-clean, four held for
  boundary review, zero generation failures, zero target-repository mutations.
- Candidate packet:
  `${NEXUSENGINE_BATCH_WORKSPACE}/source-candidates/`
- Integrated source reviews: Physics Body at `2892f28`; Physics Shape and Render
  Camera at `14dc60c`; Physics Collider at `d4fdf3c`; Physics Constraints at
  `73c4b4a`; and Render Surface in Cycle 022. Surface now has one canonical base
  owner, eight bounded leaf Kits, semantic reference guards, and deterministic
  baseline-plus-receipt replay. All six packages remain integrated-unproven.
- Tests and matrix promotion remain deferred. Integrated source is not proof.
- Remaining boundary-review packages: Physics Surfaces, Physics Integration,
  and Render Effects. Out-of-boundary files remain quarantined.
- Constraints provider synchronization and Body-detachment enforcement remain
  explicit Physics Integration/Solver gates rather than hidden coupling.
- Next bounded review: regenerate the delivery plan after the Surface commit and
  select its first dependency-ready source package.

Completion requires all 67 master packages to project complete from observed
detailed evidence, every integrated release gate to pass at one exact committed
candidate, explicit approval before that commit is fast-forwarded to `main`,
separate exact release approval before `origin/0.0.5` is created, and repeatable
post-release The Open Above validation against lock-resolved `main`.

```txt
origin/0.0.4  -> unchanged
origin/0.0.5  -> immutable approved release commit A
origin/main   -> default mutable line, at A on release and ready for 0.0.6 work
The Open Above -> HTTPS #main dependency locked to an exact SHA per validation
```

Never push `main` without explicit approval for the exact commit. Create
`origin/0.0.5` only after separate approval for the exact proven release SHA;
never force-update or delete it afterward.
