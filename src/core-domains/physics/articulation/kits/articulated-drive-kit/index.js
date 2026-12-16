import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { articulatedDrive, actuator } from "../../rig.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "articulated-drive-kit");

export function createArticulatedDriveKit(config = {}) {
  return createPureOperationKit(manifest, { articulatedDrive, actuator }, config);
}
