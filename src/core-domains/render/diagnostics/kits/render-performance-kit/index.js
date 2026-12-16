import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderPerformance } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-performance-kit");
export function createRenderPerformanceKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderPerformance }, config);
}
