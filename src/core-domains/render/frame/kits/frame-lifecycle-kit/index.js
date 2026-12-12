import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameLifecycle } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-lifecycle-kit");

export function createFrameLifecycleKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameLifecycle }, config);
}
