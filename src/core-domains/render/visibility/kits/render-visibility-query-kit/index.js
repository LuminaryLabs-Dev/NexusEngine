import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { renderVisibilityQuery } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "render-visibility-query-kit");

export function createRenderVisibilityQueryKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderVisibilityQuery }, config);
}
