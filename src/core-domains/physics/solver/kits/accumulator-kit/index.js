import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { accumulator } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "accumulator-kit");

export function createAccumulatorKit(config = {}) {
  return createPureOperationKit(manifest, { solve: accumulator }, config);
}
