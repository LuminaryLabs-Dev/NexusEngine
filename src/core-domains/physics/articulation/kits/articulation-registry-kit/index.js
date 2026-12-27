import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { registerRig, resolveRig } from "../../rig.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "articulation-registry-kit");

export const createArticulationRegistryKit = defineCalculation(manifest, { registerRig, resolveRig });
