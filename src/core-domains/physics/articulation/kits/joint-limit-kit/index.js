import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { jointLimit } from "../../rig.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "joint-limit-kit");

export const createJointLimitKit = defineCalculation(manifest, { jointLimit });
