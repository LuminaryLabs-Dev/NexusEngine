import { createPhysicsCommandBufferKit } from "./kits/physics-command-buffer-kit/index.js";
import { createPhysicsEventBufferKit } from "./kits/physics-event-buffer-kit/index.js";
import { createPhysicsIslandKit } from "./kits/physics-island-kit/index.js";
import { createPhysicsJobKit } from "./kits/physics-job-kit/index.js";
import { createPhysicsSchedulingKit } from "./kits/physics-scheduling-kit/index.js";
import { createPhysicsBarrierKit } from "./kits/physics-barrier-kit/index.js";
import { createPhysicsWorkerKit } from "./kits/physics-worker-kit/index.js";
import { createPhysicsParallelDispatchKit } from "./kits/physics-parallel-dispatch-kit/index.js";

export {
  createPhysicsCommandBufferKit,
  createPhysicsEventBufferKit,
  createPhysicsIslandKit,
  createPhysicsJobKit,
  createPhysicsSchedulingKit,
  createPhysicsBarrierKit,
  createPhysicsWorkerKit,
  createPhysicsParallelDispatchKit
};
export { PHYSICS_EXECUTION_KIT_MANIFESTS, physicsExecutionSubdomainManifest } from "./execution-manifests.js";
export { orderCommands, executeJobs } from "./execution.js";
export { stageEvents } from "./execution.js";
export { partitionIslands } from "./execution.js";
export { createJobs } from "./execution.js";
export { scheduleJobs } from "./execution.js";
export { mergeJobs } from "./execution.js";
export { answerPhysicsJob } from "./workers.js";
export { createPhysicsPool } from "./workers.js";
export { createPhysicsPipeline } from "./pipeline.js";

export function createPhysicsExecutionDomain(config = {}) {
  return [
    createPhysicsCommandBufferKit(config.commandBuffer),
    createPhysicsEventBufferKit(config.eventBuffer),
    createPhysicsIslandKit(config.island),
    createPhysicsJobKit(config.job),
    createPhysicsSchedulingKit(config.scheduling),
    createPhysicsBarrierKit(config.barrier),
    createPhysicsWorkerKit(config.worker),
    createPhysicsParallelDispatchKit(config.parallelDispatch)
  ];
}
