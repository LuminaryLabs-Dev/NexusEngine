import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS } from "../../execution-manifests.js";
import { mergeJobs } from "../../execution.js";

const manifest = PHYSICS_EXECUTION_KIT_MANIFESTS.find(entry => entry.id === "physics-barrier-kit");

export const createPhysicsBarrierKit = defineCalculation(manifest, { mergeJobs });
