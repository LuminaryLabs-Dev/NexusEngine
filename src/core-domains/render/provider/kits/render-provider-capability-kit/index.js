import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderCapability } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-capability-kit");
export function createRenderProviderCapabilityKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderCapability }, config);
}
