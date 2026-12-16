import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { providerHealth } from "../../providers.js";

const manifest = PHYSICS_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "physics-provider-health-kit");

export function createPhysicsProviderHealthKit(config = {}) {
  return createPureOperationKit(manifest, { providerHealth }, config);
}
