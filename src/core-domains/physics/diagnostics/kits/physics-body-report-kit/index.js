import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { bodyReport } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-body-report-kit");

export const createPhysicsBodyReportKit = defineCalculation(manifest, { bodyReport });
