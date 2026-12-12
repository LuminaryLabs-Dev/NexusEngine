import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { framePresent } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-present-kit");

export function createFramePresentKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: framePresent }, config);
}
