import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_DIAGNOSTICS_KIT_MANIFESTS } from "../../diagnostics-manifests.js";
import { renderDebugDraw } from "../../operations.js";

const manifest = RENDER_DIAGNOSTICS_KIT_MANIFESTS.find(entry => entry.id === "render-debug-draw-kit");
export function createRenderDebugDrawKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderDebugDraw }, config);
}
