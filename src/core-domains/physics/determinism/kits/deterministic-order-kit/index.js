import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { deterministicOrder } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "deterministic-order-kit");

export const createDeterministicOrderKit = defineCalculation(manifest, { deterministicOrder });
