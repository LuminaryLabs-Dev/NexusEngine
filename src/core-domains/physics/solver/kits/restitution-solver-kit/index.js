import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { restitutionSolver } from "../../linear-solver.js";

export { restitutionSolver };

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "restitution-solver-kit");

export const createRestitutionSolverKit = defineCalculation(manifest, { solve: restitutionSolver });
