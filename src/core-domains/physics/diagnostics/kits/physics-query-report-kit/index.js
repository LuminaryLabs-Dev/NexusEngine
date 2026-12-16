import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { queryReport } from "../../reports.js";

const manifest = PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "physics-query-report-kit");

export function createPhysicsQueryReportKit(config = {}) {
  return createPureOperationKit(manifest, { queryReport }, config);
}
