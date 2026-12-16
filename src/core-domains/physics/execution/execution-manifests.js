import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:execution";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_EXECUTION_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "physics-command-buffer-kit", domainPath, apiName: "physicsCommandBuffer",
    requires: ["n:physics", "physics:body-registry"], provides: ["n:physics:execution", "physics:command-buffer"],
    responsibility: "Freeze commands by world, epoch, tick, emitter and sequence.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-command-buffer-kit/index.js", exportName: "createPhysicsCommandBufferKit",
    publicSubpath: "./domains/physics/execution/physics-command-buffer"
  }),
  atomicKit({
    id: "physics-event-buffer-kit", domainPath, apiName: "physicsEventBuffer",
    requires: ["n:physics", "physics:contact-persistence"], provides: ["physics:event-buffer"],
    responsibility: "Stage contact, sensor and joint transitions until the host confirms success.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-event-buffer-kit/index.js", exportName: "createPhysicsEventBufferKit",
    publicSubpath: "./domains/physics/execution/physics-event-buffer"
  }),
  atomicKit({
    id: "physics-island-kit", domainPath, apiName: "physicsIsland",
    requires: ["n:physics", "physics:fixed-step-solver"], provides: ["physics:island"],
    responsibility: "Share moving-body connectivity with the mixed solver and keep static anchors read-only.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-island-kit/index.js", exportName: "createPhysicsIslandKit",
    publicSubpath: "./domains/physics/execution/physics-island"
  }),
  atomicKit({
    id: "physics-job-kit", domainPath, apiName: "physicsJob",
    requires: ["n:physics", "physics:island"], provides: ["physics:job"],
    responsibility: "Describe immutable island inputs with epoch, tick, partition, topology and attempt.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-job-kit/index.js", exportName: "createPhysicsJobKit",
    publicSubpath: "./domains/physics/execution/physics-job"
  }),
  atomicKit({
    id: "physics-scheduling-kit", domainPath, apiName: "physicsScheduling",
    requires: ["n:physics", "physics:job"], provides: ["physics:scheduling"],
    responsibility: "Plan ready work deterministically, cap queue depth and backpressure.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-scheduling-kit/index.js", exportName: "createPhysicsSchedulingKit",
    publicSubpath: "./domains/physics/execution/physics-scheduling"
  }),
  atomicKit({
    id: "physics-barrier-kit", domainPath, apiName: "physicsBarrier",
    requires: ["n:physics", "physics:job"], provides: ["physics:barrier"],
    responsibility: "Accept each current result once and commit only a complete matching set.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-barrier-kit/index.js", exportName: "createPhysicsBarrierKit",
    publicSubpath: "./domains/physics/execution/physics-barrier"
  }),
  atomicKit({
    id: "physics-worker-kit", domainPath, apiName: "physicsWorker",
    requires: ["n:physics", "physics:job"], provides: ["physics:worker"],
    responsibility: "Use the Compute worker transport for isolated solves and explicit teardown.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-worker-kit/index.js", exportName: "createPhysicsWorkerKit",
    publicSubpath: "./domains/physics/execution/physics-worker"
  }),
  atomicKit({
    id: "physics-parallel-dispatch-kit", domainPath, apiName: "physicsParallelDispatch",
    requires: ["n:physics", "physics:scheduling", "physics:barrier", "physics:worker", "physics:fixed-step-solver", "physics:body-registry", "physics:constraint-registry", "physics:step", "physics:contact-persistence", "physics:command-buffer", "physics:event-buffer"], provides: ["physics:parallel-dispatch"],
    responsibility: "Send independent jobs to actual workers and preserve a serial reference route.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-workers.mjs"],
    module: "./src/core-domains/physics/execution/kits/physics-parallel-dispatch-kit/index.js", exportName: "createPhysicsParallelDispatchKit",
    publicSubpath: "./domains/physics/execution/physics-parallel-dispatch"
  }),
]);

export const physicsExecutionSubdomainManifest = domainNode({
  id: "physics-execution-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Execution",
  responsibility: "Schedule one bounded, ordered set of mixed solver jobs per frame.", owns: ["Schedule one bounded, ordered set of mixed solver jobs per frame."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_EXECUTION_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
