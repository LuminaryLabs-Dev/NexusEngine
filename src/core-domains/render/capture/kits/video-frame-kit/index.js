import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_CAPTURE_KIT_MANIFESTS } from "../../capture-manifests.js";
import { videoFrame } from "../../operations.js";

const manifest = RENDER_CAPTURE_KIT_MANIFESTS.find(entry => entry.id === "video-frame-kit");
export function createVideoFrameKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: videoFrame }, config);
}
