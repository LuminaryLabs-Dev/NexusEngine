import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { visibilityCache } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "visibility-cache-kit");

export function createVisibilityCacheKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: visibilityCache }, config);
}
