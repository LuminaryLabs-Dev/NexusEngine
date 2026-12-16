import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderCapabilityReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-capability-report-kit");
export function createRenderCapabilityReportKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderCapabilityReport }, config);
}
