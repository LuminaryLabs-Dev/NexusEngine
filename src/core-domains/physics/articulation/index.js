import { createArticulationTreeKit } from "./kits/articulation-tree-kit/index.js";
import { createArticulationRegistryKit } from "./kits/articulation-registry-kit/index.js";
import { createArticulatedBodyKit } from "./kits/articulated-body-kit/index.js";
import { createInverseDynamicsKit } from "./kits/inverse-dynamics-kit/index.js";
import { createJointStateKit } from "./kits/joint-state-kit/index.js";
import { createJointLimitKit } from "./kits/joint-limit-kit/index.js";
import { createJointMotorKit } from "./kits/joint-motor-kit/index.js";
import { createArticulatedDriveKit } from "./kits/articulated-drive-kit/index.js";

export {
  createArticulationTreeKit,
  createArticulationRegistryKit,
  createArticulatedBodyKit,
  createInverseDynamicsKit,
  createJointStateKit,
  createJointLimitKit,
  createJointMotorKit,
  createArticulatedDriveKit
};
export { PHYSICS_ARTICULATION_KIT_MANIFESTS, physicsArticulationSubdomainManifest } from "./articulation-manifests.js";
export { articulationTree } from "./rig.js";
export { registerRig, resolveRig, compileArticulation } from "./rig.js";
export { articulatedBody } from "./dynamics.js";
export { inverseDynamics } from "./dynamics.js";
export { jointState } from "./rig.js";
export { jointLimit } from "./rig.js";
export { jointMotor } from "./rig.js";
export { articulatedDrive, actuator } from "./rig.js";

export function createPhysicsArticulationDomain(config = {}) {
  return [
    createArticulationTreeKit(config.articulationTree),
    createArticulationRegistryKit(config.articulationRegistry),
    createArticulatedBodyKit(config.articulatedBody),
    createInverseDynamicsKit(config.inverseDynamics),
    createJointStateKit(config.jointState),
    createJointLimitKit(config.jointLimit),
    createJointMotorKit(config.jointMotor),
    createArticulatedDriveKit(config.articulatedDrive)
  ];
}
