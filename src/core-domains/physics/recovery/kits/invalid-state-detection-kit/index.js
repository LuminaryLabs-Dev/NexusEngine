import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_RECOVERY_KIT_MANIFESTS } from "../../recovery-manifests.js";
import { detectInvalidState } from "../../recovery.js";

const manifest = PHYSICS_RECOVERY_KIT_MANIFESTS.find(entry => entry.id === "invalid-state-detection-kit");

export function createInvalidStateDetectionKit(config = {}) {
  return createPureOperationKit(manifest, { detectInvalidState }, config);
}
