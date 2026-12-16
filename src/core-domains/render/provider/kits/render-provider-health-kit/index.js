import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderHealth } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-health-kit");
export function createRenderProviderHealthKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderHealth }, config);
}
