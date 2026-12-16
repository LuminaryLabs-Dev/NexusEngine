import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { jointMotor } from "../../rig.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "joint-motor-kit");

export function createJointMotorKit(config = {}) {
  return createPureOperationKit(manifest, { jointMotor }, config);
}
