import { createContactRecoveryKit } from "./kits/contact-recovery-kit/index.js";
import { createInvalidStateDetectionKit } from "./kits/invalid-state-detection-kit/index.js";
import { createKillBoundaryKit } from "./kits/kill-boundary-kit/index.js";
import { createPhysicsFailureReceiptKit } from "./kits/physics-failure-receipt-kit/index.js";
import { createSoftRespawnContractKit } from "./kits/soft-respawn-contract-kit/index.js";

export {
  createContactRecoveryKit,
  createInvalidStateDetectionKit,
  createKillBoundaryKit,
  createPhysicsFailureReceiptKit,
  createSoftRespawnContractKit
};
export { PHYSICS_RECOVERY_KIT_MANIFESTS, physicsRecoverySubdomainManifest } from "./recovery-manifests.js";
export { recoverContacts } from "./recovery.js";
export { detectInvalidState } from "./recovery.js";
export { boundaryTransition } from "./recovery.js";
export { failureReceipt } from "./recovery.js";
export { respawnRequest, simulationRecovery } from "./recovery.js";

export function createPhysicsRecoveryDomain(config = {}) {
  return [
    createContactRecoveryKit(config.contactRecovery),
    createInvalidStateDetectionKit(config.invalidStateDetection),
    createKillBoundaryKit(config.killBoundary),
    createPhysicsFailureReceiptKit(config.failureReceipt),
    createSoftRespawnContractKit(config.softRespawnContract)
  ];
}
