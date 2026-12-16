import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderDeviceReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-device-report-kit");
export function createRenderDeviceReportKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderDeviceReport }, config);
}
