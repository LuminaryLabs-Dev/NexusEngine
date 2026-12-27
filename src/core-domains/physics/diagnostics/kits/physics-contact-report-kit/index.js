import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { contactReport } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-contact-report-kit");

export const createPhysicsContactReportKit = defineCalculation(manifest, { contactReport });
