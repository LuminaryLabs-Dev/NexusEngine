import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameFence } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-fence-kit");

export function createFrameFenceKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameFence }, config);
}
