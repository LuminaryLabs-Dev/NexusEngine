import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { orderCommands } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-command-buffer-kit");

export function createPhysicsCommandBufferKit(config = {}) {
  return createPureOperationKit(manifest, { orderCommands }, config);
}
