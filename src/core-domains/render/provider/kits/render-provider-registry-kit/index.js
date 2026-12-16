import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderRegistry } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-registry-kit");
export function createRenderProviderRegistryKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderRegistry }, config);
}
