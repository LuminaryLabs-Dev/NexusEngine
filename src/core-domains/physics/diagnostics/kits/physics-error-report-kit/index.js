import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { createErrorReport } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-error-report-kit");

export function createPhysicsErrorReportKit(config = {}) {
  return createPureOperationKit(manifest, { createErrorReport }, config);
}
