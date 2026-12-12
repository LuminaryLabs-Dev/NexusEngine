import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameSubmit } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-submit-kit");

export function createFrameSubmitKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameSubmit }, config);
}
