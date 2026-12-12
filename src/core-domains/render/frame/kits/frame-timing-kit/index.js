import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameTiming } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-timing-kit");

export function createFrameTimingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameTiming }, config);
}
