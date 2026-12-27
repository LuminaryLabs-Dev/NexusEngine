import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS } from "../../determinism-manifests.js";
import { restoreCheckpoint } from "../../state.js";

const manifest = PHYSICS_DETERMINISM_KIT_MANIFESTS.find(entry => entry.id === "physics-rollback-kit");

export const createPhysicsRollbackKit = defineCalculation(manifest, { restoreCheckpoint });
