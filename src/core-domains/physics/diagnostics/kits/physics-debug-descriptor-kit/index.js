import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { debugDescriptors } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-debug-descriptor-kit");

export function createPhysicsDebugDescriptorKit(config = {}) {
  return createPureOperationKit(manifest, { debugDescriptors }, config);
}
