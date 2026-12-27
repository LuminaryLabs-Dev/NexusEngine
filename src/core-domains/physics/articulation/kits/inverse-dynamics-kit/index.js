import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { inverseDynamics } from "../../dynamics.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "inverse-dynamics-kit");

export const createInverseDynamicsKit = defineCalculation(manifest, { inverseDynamics });
