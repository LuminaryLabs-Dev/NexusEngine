import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { contactResolution } from "../../linear-solver.js";

export { contactResolution };

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "contact-resolution-kit");

export const createContactResolutionKit = defineCalculation(manifest, { solve: contactResolution });
