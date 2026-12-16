import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { renderReadback } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "render-readback-kit");
export function createRenderReadbackKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderReadback }, config);
}
