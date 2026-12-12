import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameCommand } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-command-kit");

export function createFrameCommandKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameCommand }, config);
}
