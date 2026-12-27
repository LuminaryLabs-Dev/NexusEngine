import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { jointMotor } from "../../rig.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "joint-motor-kit");

export const createJointMotorKit = defineCalculation(manifest, { jointMotor });
