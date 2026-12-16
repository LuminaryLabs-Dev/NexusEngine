import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:provider";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_PROVIDER_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "physics-provider-capability-kit", domainPath, apiName: "physicsProviderCapability",
    requires: ["n:physics", "physics:provider-contract"], provides: ["n:physics:provider", "physics:provider-capability"],
    responsibility: "Reuse runtime negotiation to distinguish native, projected and unsupported behavior.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-provider-integration.mjs"],
    module: "./src/core-domains/physics/provider/kits/physics-provider-capability-kit/index.js", exportName: "createPhysicsProviderCapabilityKit",
    publicSubpath: "./domains/physics/provider/physics-provider-capability"
  }),
  atomicKit({
    id: "physics-provider-selection-kit", domainPath, apiName: "physicsProviderSelection",
    requires: ["n:physics", "physics:provider-capability"], provides: ["physics:provider-selection"],
    responsibility: "Select deterministically by required features, version, environment and explicit preference.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-provider-integration.mjs"],
    module: "./src/core-domains/physics/provider/kits/physics-provider-selection-kit/index.js", exportName: "createPhysicsProviderSelectionKit",
    publicSubpath: "./domains/physics/provider/physics-provider-selection"
  }),
  atomicKit({
    id: "physics-provider-health-kit", domainPath, apiName: "physicsProviderHealth",
    requires: ["n:physics", "physics:provider-contract"], provides: ["physics:provider-health"],
    responsibility: "Report startup, ready, degraded, reset and disposed status without mutating the solver.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-provider-integration.mjs"],
    module: "./src/core-domains/physics/provider/kits/physics-provider-health-kit/index.js", exportName: "createPhysicsProviderHealthKit",
    publicSubpath: "./domains/physics/provider/physics-provider-health"
  }),
  atomicKit({
    id: "physics-provider-registry-kit", domainPath, apiName: "physicsProviderRegistry",
    requires: ["n:physics", "physics:provider-selection", "physics:provider-health"], provides: ["physics:provider-registry"],
    responsibility: "Track immutable provider descriptors keyed by ID and version separately from live handles.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-provider-integration.mjs"],
    module: "./src/core-domains/physics/provider/kits/physics-provider-registry-kit/index.js", exportName: "createPhysicsProviderRegistryKit",
    publicSubpath: "./domains/physics/provider/physics-provider-registry"
  }),
  atomicKit({
    id: "physics-provider-fallback-kit", domainPath, apiName: "physicsProviderFallback",
    requires: ["n:physics", "physics:provider-registry"], provides: ["physics:provider-fallback"],
    responsibility: "Apply explicit reject or projected policy only at a valid transaction boundary.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-provider-integration.mjs"],
    module: "./src/core-domains/physics/provider/kits/physics-provider-fallback-kit/index.js", exportName: "createPhysicsProviderFallbackKit",
    publicSubpath: "./domains/physics/provider/physics-provider-fallback"
  }),
]);

export const physicsProviderSubdomainManifest = domainNode({
  id: "physics-provider-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Provider",
  responsibility: "Discover and select host providers and recover compatible checkpoints.", owns: ["Discover and select host providers and recover compatible checkpoints."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_PROVIDER_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
