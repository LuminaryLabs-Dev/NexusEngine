import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_RECOVERY_KIT_MANIFESTS } from "../../recovery-manifests.js";
import { respawnRequest, simulationRecovery } from "../../recovery.js";

const manifest = PHYSICS_RECOVERY_KIT_MANIFESTS.find(entry => entry.id === "soft-respawn-contract-kit");

export function createSoftRespawnContractKit(config = {}) {
  return createPureOperationKit(manifest, { respawnRequest, simulationRecovery }, config);
}
