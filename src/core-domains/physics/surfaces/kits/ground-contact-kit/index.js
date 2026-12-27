import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { groundContact } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "ground-contact-kit");

export const createGroundContactKit = defineCalculation(manifest, { evaluate: groundContact });
