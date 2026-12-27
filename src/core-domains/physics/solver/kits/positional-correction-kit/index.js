import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { positionalCorrection } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "positional-correction-kit");

export const createPositionalCorrectionKit = defineCalculation(manifest, { solve: positionalCorrection });
