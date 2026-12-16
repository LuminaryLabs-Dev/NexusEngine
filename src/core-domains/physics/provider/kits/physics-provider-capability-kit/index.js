import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { providerCapabilities, supportsProvider, nativeReactions } from "../../providers.js";

const manifest = PHYSICS_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "physics-provider-capability-kit");

export function createPhysicsProviderCapabilityKit(config = {}) {
  return createPureOperationKit(manifest, { providerCapabilities, supportsProvider, nativeReactions }, config);
}
