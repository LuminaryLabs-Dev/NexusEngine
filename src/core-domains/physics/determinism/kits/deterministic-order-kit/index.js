import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { deterministicOrder } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "deterministic-order-kit");

export function createDeterministicOrderKit(config = {}) {
  return createPureOperationKit(manifest, { deterministicOrder }, config);
}
