import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameContext } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-context-kit");

export function createFrameContextKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameContext }, config);
}
