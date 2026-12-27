import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { createProviderRegistry } from "../../providers.js";

const manifest = PHYSICS_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "physics-provider-registry-kit");

export const createPhysicsProviderRegistryKit = defineCalculation(manifest, { createProviderRegistry });
