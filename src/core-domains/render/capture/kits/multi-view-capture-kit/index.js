import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { multiViewCapture } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "multi-view-capture-kit");
export function createMultiViewCaptureKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: multiViewCapture }, config);
}
