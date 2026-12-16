import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_RECOVERY_KIT_MANIFESTS } from "../../recovery-manifests.js";
import { boundaryTransition } from "../../recovery.js";

const manifest = PHYSICS_RECOVERY_KIT_MANIFESTS.find(entry => entry.id === "kill-boundary-kit");

export function createKillBoundaryKit(config = {}) {
  return createPureOperationKit(manifest, { boundaryTransition }, config);
}
