import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { answerPhysicsJob } from "../../workers.js";

export { answerPhysicsJob };

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-worker-kit");

export function createPhysicsWorkerKit(config = {}) {
  return createPureOperationKit(manifest, { answerPhysicsJob }, config);
}
