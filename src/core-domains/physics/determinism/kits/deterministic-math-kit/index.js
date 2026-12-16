import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { fixedTime } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "deterministic-math-kit");

export function createDeterministicMathKit(config = {}) {
  return createPureOperationKit(manifest, { fixedTime }, config);
}
