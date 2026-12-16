import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { renderCapture } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "render-capture-kit");
export function createRenderCaptureKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderCapture }, config);
}
