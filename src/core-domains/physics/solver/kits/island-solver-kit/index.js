import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { islandSolver } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "island-solver-kit");

export const createIslandSolverKit = defineCalculation(manifest, { solve: islandSolver });
