import { createPhysicsProviderCapabilityKit } from "./kits/physics-provider-capability-kit/index.js";
import { createPhysicsProviderSelectionKit } from "./kits/physics-provider-selection-kit/index.js";
import { createPhysicsProviderHealthKit } from "./kits/physics-provider-health-kit/index.js";
import { createPhysicsProviderRegistryKit } from "./kits/physics-provider-registry-kit/index.js";
import { createPhysicsProviderFallbackKit } from "./kits/physics-provider-fallback-kit/index.js";

export {
  createPhysicsProviderCapabilityKit,
  createPhysicsProviderSelectionKit,
  createPhysicsProviderHealthKit,
  createPhysicsProviderRegistryKit,
  createPhysicsProviderFallbackKit
};
export { PHYSICS_PROVIDER_KIT_MANIFESTS, physicsProviderSubdomainManifest } from "./provider-manifests.js";
export { providerCapabilities, supportsProvider } from "./providers.js";
export { selectProvider } from "./providers.js";
export { providerHealth } from "./providers.js";
export { createProviderRegistry } from "./providers.js";
export { withFallback } from "./providers.js";
export { createPhysicsProviderContractKit } from "../contracts/kits/physics-provider-contract-kit/index.js";

export function createPhysicsProviderDomain(config = {}) {
  return [
    createPhysicsProviderCapabilityKit(config.providerCapability),
    createPhysicsProviderSelectionKit(config.providerSelection),
    createPhysicsProviderHealthKit(config.providerHealth),
    createPhysicsProviderRegistryKit(config.providerRegistry),
    createPhysicsProviderFallbackKit(config.providerFallback)
  ];
}
export { nativeReactions } from "./providers.js";
