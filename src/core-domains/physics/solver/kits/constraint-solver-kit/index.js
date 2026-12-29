import { solveJoint } from "../../coupled-joint.js";
import { solveJointRow } from "../../joint-row.js";
import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { constraintSolver } from "../../linear-solver.js";

export { constraintSolver };

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "constraint-solver-kit");

export const createConstraintSolverKit = defineCalculation(manifest, { solve: constraintSolver, solveRow: solveJointRow, solveJoint });
