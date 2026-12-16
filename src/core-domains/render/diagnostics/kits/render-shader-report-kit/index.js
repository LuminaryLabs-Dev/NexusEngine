import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderShaderReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-shader-report-kit");
export function createRenderShaderReportKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderShaderReport }, config);
}
