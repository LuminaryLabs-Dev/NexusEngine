import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { capabilityReport } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-capability-report-kit");

export const createPhysicsCapabilityReportKit = defineCalculation(manifest, { capabilityReport });
