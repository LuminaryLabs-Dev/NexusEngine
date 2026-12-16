import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:determinism";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_DETERMINISM_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "deterministic-math-kit", domainPath, apiName: "physicsDeterministicMath",
    requires: ["n:physics"], provides: ["n:physics:determinism", "physics:deterministic-math"],
    responsibility: "Fix accumulation order, operation order and finite-value policy for declared targets.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/deterministic-math-kit/index.js", exportName: "createDeterministicMathKit",
    publicSubpath: "./domains/physics/determinism/deterministic-math"
  }),
  atomicKit({
    id: "deterministic-order-kit", domainPath, apiName: "physicsDeterministicOrder",
    requires: ["n:physics"], provides: ["physics:deterministic-order"],
    responsibility: "Define a total order over structured identities, avoiding locale-sensitive comparison.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/deterministic-order-kit/index.js", exportName: "createDeterministicOrderKit",
    publicSubpath: "./domains/physics/determinism/deterministic-order"
  }),
  atomicKit({
    id: "deterministic-seed-kit", domainPath, apiName: "physicsDeterministicSeed",
    requires: ["n:physics"], provides: ["physics:deterministic-seed"],
    responsibility: "Use explicit seeds and stable per-world, tick and entity streams where randomness is required.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/deterministic-seed-kit/index.js", exportName: "createDeterministicSeedKit",
    publicSubpath: "./domains/physics/determinism/deterministic-seed"
  }),
  atomicKit({
    id: "physics-state-hash-kit", domainPath, apiName: "physicsStateHash",
    requires: ["n:physics", "physics:deterministic-order"], provides: ["physics:state-hash"],
    responsibility: "Version a canonical encoding of authoritative state and logical events.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/physics-state-hash-kit/index.js", exportName: "createPhysicsStateHashKit",
    publicSubpath: "./domains/physics/determinism/physics-state-hash"
  }),
  atomicKit({
    id: "physics-parity-kit", domainPath, apiName: "physicsParity",
    requires: ["n:physics", "physics:state-hash"], provides: ["physics:parity"],
    responsibility: "Compare serial and worker timelines using state digests and field-level differences.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/physics-parity-kit/index.js", exportName: "createPhysicsParityKit",
    publicSubpath: "./domains/physics/determinism/physics-parity"
  }),
  atomicKit({
    id: "physics-checkpoint-kit", domainPath, apiName: "physicsCheckpoint",
    requires: ["n:physics", "physics:state-hash"], provides: ["physics:checkpoint"],
    responsibility: "Capture restorable state, participant revisions, cursors, provider identity and time.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/physics-checkpoint-kit/index.js", exportName: "createPhysicsCheckpointKit",
    publicSubpath: "./domains/physics/determinism/physics-checkpoint"
  }),
  atomicKit({
    id: "physics-rollback-kit", domainPath, apiName: "physicsRollback",
    requires: ["n:physics", "physics:checkpoint"], provides: ["physics:rollback"],
    responsibility: "Restore participants in dependency order and invalidate all abandoned job attempts.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/physics-rollback-kit/index.js", exportName: "createPhysicsRollbackKit",
    publicSubpath: "./domains/physics/determinism/physics-rollback"
  }),
  atomicKit({
    id: "physics-replay-kit", domainPath, apiName: "physicsReplay",
    requires: ["n:physics", "physics:parity", "physics:rollback"], provides: ["physics:replay"],
    responsibility: "Replay accepted inputs from the same checkpoint and content identities.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-determinism.mjs"],
    module: "./src/core-domains/physics/determinism/kits/physics-replay-kit/index.js", exportName: "createPhysicsReplayKit",
    publicSubpath: "./domains/physics/determinism/physics-replay"
  }),
]);

export const physicsDeterminismSubdomainManifest = domainNode({
  id: "physics-determinism-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Determinism",
  responsibility: "Record deterministic inputs, compare replay and restore participating owners.", owns: ["Record deterministic inputs, compare replay and restore participating owners."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_DETERMINISM_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
