import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { postprocessGraph } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "postprocess-graph-kit");
export function createPostprocessGraphKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: postprocessGraph }, config);
}
