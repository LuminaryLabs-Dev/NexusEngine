import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderGpuTiming } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-gpu-timing-kit");
export function createRenderGpuTimingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderGpuTiming }, config);
}
