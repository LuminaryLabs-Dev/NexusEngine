import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { createProfiler, summarizeSamples } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-performance-kit");

export const createPhysicsPerformanceKit = defineCalculation(manifest, { createProfiler, summarizeSamples });
