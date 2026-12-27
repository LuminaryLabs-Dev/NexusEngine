import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { providerCapabilities, supportsProvider, nativeReactions } from "../../providers.js";

const manifest = PHYSICS_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "physics-provider-capability-kit");

export const createPhysicsProviderCapabilityKit = defineCalculation(manifest, { providerCapabilities, supportsProvider, nativeReactions });
