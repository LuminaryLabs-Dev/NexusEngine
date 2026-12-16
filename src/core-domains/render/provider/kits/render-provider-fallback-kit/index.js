import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderFallback } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-fallback-kit");
export function createRenderProviderFallbackKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderFallback }, config);
}
