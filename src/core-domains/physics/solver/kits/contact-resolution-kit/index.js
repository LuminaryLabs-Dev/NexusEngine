import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS } from "../../solver-manifests.js";
import { contactResolution } from "../../linear-solver.js";

const manifest = PHYSICS_SOLVER_KIT_MANIFESTS.find(entry => entry.id === "contact-resolution-kit");

export function createContactResolutionKit(config = {}) {
  return createPureOperationKit(manifest, { solve: contactResolution }, config);
}
