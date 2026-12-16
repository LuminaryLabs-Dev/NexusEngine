import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { createJobs } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-job-kit");

export function createPhysicsJobKit(config = {}) {
  return createPureOperationKit(manifest, { createJobs }, config);
}
