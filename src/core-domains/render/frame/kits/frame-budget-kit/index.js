import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_FRAME_KIT_MANIFESTS } from "../../frame-manifests.js";
import { frameBudget } from "../../frame.js";

const manifest = RENDER_FRAME_KIT_MANIFESTS.find(entry => entry.id === "frame-budget-kit");

export function createFrameBudgetKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: frameBudget }, config);
}
