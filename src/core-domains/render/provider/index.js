export * from "./operations.js";
export * from "./provider-manifests.js";
import { createRenderProviderRegistryKit } from "./kits/render-provider-registry-kit/index.js";
export { createRenderProviderRegistryKit };
import { createRenderProviderSelectionKit } from "./kits/render-provider-selection-kit/index.js";
export { createRenderProviderSelectionKit };
import { createRenderProviderCapabilityKit } from "./kits/render-provider-capability-kit/index.js";
export { createRenderProviderCapabilityKit };
import { createRenderProviderHealthKit } from "./kits/render-provider-health-kit/index.js";
export { createRenderProviderHealthKit };
import { createRenderProviderFallbackKit } from "./kits/render-provider-fallback-kit/index.js";
export { createRenderProviderFallbackKit };
import { createRenderProviderVersionKit } from "./kits/render-provider-version-kit/index.js";
export { createRenderProviderVersionKit };
import { createRenderProviderIntegrityKit } from "./kits/render-provider-integrity-kit/index.js";
export { createRenderProviderIntegrityKit };

export function createRenderProviderDomain(config = {}) {
  return [
    createRenderProviderRegistryKit(config.renderProviderRegistry),
    createRenderProviderSelectionKit(config.renderProviderSelection),
    createRenderProviderCapabilityKit(config.renderProviderCapability),
    createRenderProviderHealthKit(config.renderProviderHealth),
    createRenderProviderFallbackKit(config.renderProviderFallback),
    createRenderProviderVersionKit(config.renderProviderVersion),
    createRenderProviderIntegrityKit(config.renderProviderIntegrity)
  ];
}
