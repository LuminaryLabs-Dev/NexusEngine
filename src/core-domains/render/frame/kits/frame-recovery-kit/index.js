import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameRecovery } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-recovery-kit");

export function createFrameRecoveryKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameRecovery }, config);
}
