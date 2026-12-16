import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderMemoryReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-memory-report-kit");
export function createRenderMemoryReportKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderMemoryReport }, config);
}
