import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { scheduleJobs } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-scheduling-kit");

export const createPhysicsSchedulingKit = defineCalculation(manifest, { scheduleJobs });
