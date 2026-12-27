import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { stageEvents } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-event-buffer-kit");

export const createPhysicsEventBufferKit = defineCalculation(manifest, { stageEvents });
