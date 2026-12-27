import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderResourceReport } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-resource-report-kit");
export const createRenderResourceReportKit = defineCalculation(manifest, { evaluate: renderResourceReport });
