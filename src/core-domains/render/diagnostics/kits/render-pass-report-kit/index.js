import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderPassReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-pass-report-kit");
export function createRenderPassReportKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderPassReport }, config);
}
