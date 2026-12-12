import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameRequest } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-request-kit");

export function createFrameRequestKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameRequest }, config);
}
