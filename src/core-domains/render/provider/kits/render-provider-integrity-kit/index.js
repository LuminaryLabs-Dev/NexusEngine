import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderIntegrity } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-integrity-kit");
export function createRenderProviderIntegrityKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderIntegrity }, config);
}
