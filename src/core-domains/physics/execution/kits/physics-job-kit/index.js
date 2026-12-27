import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { createJobs } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-job-kit");

export const createPhysicsJobKit = defineCalculation(manifest, { createJobs });
