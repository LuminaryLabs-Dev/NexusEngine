import { solveJoint } from "../../coupled-joint.js";
import { solveJointRow } from "../../joint-row.js";
import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { constraintSolver } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "constraint-solver-kit");

export function createConstraintSolverKit(config = {}) {
  return createPureOperationKit(manifest, { solve: constraintSolver, solveRow: solveJointRow, solveJoint }, config);
}
