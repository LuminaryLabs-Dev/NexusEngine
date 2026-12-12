# Physics Constraints contract

Constraints defines portable relationships between two distinct registered bodies.
It owns descriptor validation and registry lifecycle, including broken-state
evidence. A solver/provider must separately implement physical motion.

Attachment frames are `frames.bodyA` and `frames.bodyB`, each in its body's local
coordinates. Positions default to zero. Rotations use normalized XYZW quaternions
with a canonical sign. Axes default to positive X and normalize without overflow.
Vectors with magnitude at most 1e-12 reject. Input objects remain unchanged.
Unit-length values within `4 * Number.EPSILON` retain their components exactly
(except signed zero and quaternion sign canonicalization). This makes repeated
normalization and JSON round trips stable without rounding arbitrary directions.
The same tolerance applies to newly normalized results. Do not interpret this
as a promise of exact equivalence for arbitrarily rescaled floating-point inputs.

| Type | Parameter contract |
| --- | --- |
| Ball socket, fixed | Attachment frames; no additional parameters |
| Hinge, slider | Unit `axisA` and `axisB`; limits use the separate Limit descriptor |
| Cone twist | Cone angle [0, pi], ordered twist limits [-pi, pi], radians |
| Distance | Nonnegative ordered minimum/maximum distance, defaults 0/1 |
| Spring | Linear/angular mode, positive stiffness, nonnegative damping; linear rest is nonnegative |
| Limit | Linear/angular mode, ordered minimum/maximum |
| Motor | Target velocity, positive maxForce for linear or maxTorque for angular |
| Drive | Target position/velocity, nonnegative stiffness and damping, mode-specific effort |

Linear units follow the owning Physics world; angular values use radians. The
constraint schema does not introduce a unit conversion. Spring stiffness defaults
to 1, drive stiffness to 0, and mode-specific maximum effort to 1. Damping and
targets default to zero.

Break policies default disabled. Enabled policies require positive force and/or
torque thresholds. Equality reaches a threshold. Only enabled constraints can
break; a broken record is terminal for replacement and re-enabling, but can be
removed. Measurements and exceeded-threshold flags remain in the broken record.

`defineConstraint`, `replaceConstraint`, `removeConstraint`,
`transitionConstraint`, and `breakConstraint` require an operation ID. Retrying an
identical normalized request returns the original receipt, including after a
snapshot restore. Reusing an ID with different content rejects. New successful
commands advance the operation sequence; only changed records advance record and
registry revisions. Expected revisions reject stale edits. All counters must be
safe integers; exhaustion fails before any state change.
Existing receipt hashes are not rewritten. Validate saved development snapshots
and raw-request replay against their originating source before migration: an
already near-unit input can normalize differently from the pre-correction source.

Constraint IDs may include `constructor` or `__proto__`. Operation IDs reserve
own property names of Object.prototype because the shared Runtime command ledger
uses an object map. Raw update/configure/applyCommand/setDescriptor APIs reject;
use the typed operations. Reset explicitly clears records and retained receipts.

Snapshots validate schemas, identity, counters, sorted indexes, receipts, body
references and break evidence before replacing state. Failed commands/restores
leave the current registry and receipts unchanged. Snapshot restoration preserves
the existing Runtime revision semantics; it is not an Authoring history epoch.

Before deleting a body, call `assertBodyDetachable(bodyId)` and resolve each
referencing constraint, including disabled or broken records. Body removal does
not automatically call this guard. `validateReferences()` detects missing bodies
after an external removal. Automatic cross-domain deletion coordination remains
the integration owner's responsibility.

Proof: the `tests/core-domains/core-physics-constraints-*.mjs` suites cover
descriptors (including standalone normalization regressions), registry mutations,
all installed kits and public factories.

### Projected response

The installed Solver exposes `physicsConstraintSolver.solveRow(descriptor, state)`
for motor, drive, spring, limit and distance rows. Supply a positive step, joint
position, projected velocities A and B (`velocityA`, `velocityB`), effective
inverse masses (`inverseA`, `inverseB`) and optional tickId. Angular rows use
radians and inverse inertias. Relative velocity is B minus A. The caller owns
frame projection, integration and applying the returned break evaluation to the
registry. A breaking impulse applies on the breaking tick. Coupled joints reject
this single-row path. Descriptor support alone does not imply provider support.

The fixed-step solver accepts either static contact rows or a synchronous
`(bodies, tickIndex, step) => rows` callback. Recompute collision witnesses
from the isolated body snapshot each tick and omit sensors from solid rows.
Tick indices start at zero per batch.

For rigid contacts supply a world-space row `point`, XYZW body `rotation`,
world-space `angularVelocity` and nonnegative scalar `inverseInertia`.
The scalar assumes an isotropic inertia tensor. Omit angular fields for the
linear response. The fixed-step solver advances orientation at the solved
angular velocity and measures residuals at contact points.

For two isolated spheres use `physicsFixedStepSolver.advanceSpherePair`
with two bodies and an options object containing shapeA, shapeB and step.
The method advances to impact, resolves restitution and friction, corrects
initial penetration and integrates the remainder. A miss returns null time
of impact. General multi-body continuous response remains outside this API.
