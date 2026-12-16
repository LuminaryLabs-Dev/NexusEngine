import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { selectProvider } from "../../providers.js";

const manifest = PHYSICS_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "physics-provider-selection-kit");

export function createPhysicsProviderSelectionKit(config = {}) {
  return createPureOperationKit(manifest, { selectProvider }, config);
}
