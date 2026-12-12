import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { framePacing } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-pacing-kit");

export function createFramePacingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: framePacing }, config);
}
