import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { withFallback } from "../../providers.js";

const manifest = PHYSICS_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "physics-provider-fallback-kit");

export function createPhysicsProviderFallbackKit(config = {}) {
  return createPureOperationKit(manifest, { withFallback }, config);
}
