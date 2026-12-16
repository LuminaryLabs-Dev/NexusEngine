import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_RECOVERY_KIT_MANIFESTS } from "../../recovery-manifests.js";
import { failureReceipt } from "../../recovery.js";

const manifest = PHYSICS_RECOVERY_KIT_MANIFESTS.find(entry => entry.id === "physics-failure-receipt-kit");

export function createPhysicsFailureReceiptKit(config = {}) {
  return createPureOperationKit(manifest, { failureReceipt }, config);
}
