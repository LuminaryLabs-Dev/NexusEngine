import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderSelection } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-selection-kit");
export function createRenderProviderSelectionKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderSelection }, config);
}
