import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderErrorReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-error-report-kit");
export const createRenderErrorReportKit = defineCalculation(manifest, { evaluate: renderErrorReport });
