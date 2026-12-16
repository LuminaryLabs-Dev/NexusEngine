import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_RECOVERY_KIT_MANIFESTS } from "../../recovery-manifests.js";
import { recoverContacts } from "../../recovery.js";

const manifest = PHYSICS_RECOVERY_KIT_MANIFESTS.find(entry => entry.id === "contact-recovery-kit");

export function createContactRecoveryKit(config = {}) {
  return createPureOperationKit(manifest, { recoverContacts }, config);
}
