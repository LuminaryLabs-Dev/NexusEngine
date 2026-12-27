import { domainNode, atomicKit } from "../../manifest-input.js";
const domainPath = "n:render:provider";
const requires = ["n:render"];
const proofReferences = ["tests/core-domains/core-render-flight.mjs"];
export const RENDER_PROVIDER_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "render-provider-registry-kit", domainPath, apiName: "renderProviderRegistry",
    responsibility: "Evaluate render provider registry for render backend admission and selection.",
    provides: ["n:render:provider", "render:render-provider-registry"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-registry-kit/index.js", exportName: "createRenderProviderRegistryKit",
    publicSubpath: "./domains/render/provider/render-provider-registry"
  }),
  atomicKit({
    stateless: true, id: "render-provider-selection-kit", domainPath, apiName: "renderProviderSelection",
    responsibility: "Evaluate render provider selection for render backend admission and selection.",
    provides: ["render:render-provider-selection"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-selection-kit/index.js", exportName: "createRenderProviderSelectionKit",
    publicSubpath: "./domains/render/provider/render-provider-selection"
  }),
  atomicKit({
    stateless: true, id: "render-provider-capability-kit", domainPath, apiName: "renderProviderCapability",
    responsibility: "Evaluate render provider capability for render backend admission and selection.",
    provides: ["render:render-provider-capability"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-capability-kit/index.js", exportName: "createRenderProviderCapabilityKit",
    publicSubpath: "./domains/render/provider/render-provider-capability"
  }),
  atomicKit({
    stateless: true, id: "render-provider-health-kit", domainPath, apiName: "renderProviderHealth",
    responsibility: "Evaluate render provider health for render backend admission and selection.",
    provides: ["render:render-provider-health"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-health-kit/index.js", exportName: "createRenderProviderHealthKit",
    publicSubpath: "./domains/render/provider/render-provider-health"
  }),
  atomicKit({
    stateless: true, id: "render-provider-fallback-kit", domainPath, apiName: "renderProviderFallback",
    responsibility: "Evaluate render provider fallback for render backend admission and selection.",
    provides: ["render:render-provider-fallback"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-fallback-kit/index.js", exportName: "createRenderProviderFallbackKit",
    publicSubpath: "./domains/render/provider/render-provider-fallback"
  }),
  atomicKit({
    stateless: true, id: "render-provider-version-kit", domainPath, apiName: "renderProviderVersion",
    responsibility: "Evaluate render provider version for render backend admission and selection.",
    provides: ["render:render-provider-version"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-version-kit/index.js", exportName: "createRenderProviderVersionKit",
    publicSubpath: "./domains/render/provider/render-provider-version"
  }),
  atomicKit({
    stateless: true, id: "render-provider-integrity-kit", domainPath, apiName: "renderProviderIntegrity",
    responsibility: "Evaluate render provider integrity for render backend admission and selection.",
    provides: ["render:render-provider-integrity"], proofReferences,
    module: "./src/core-domains/render/provider/kits/render-provider-integrity-kit/index.js", exportName: "createRenderProviderIntegrityKit",
    publicSubpath: "./domains/render/provider/render-provider-integrity"
  }),
]);
export const renderProviderSubdomainManifest = domainNode({
  id: "render-provider-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Provider", responsibility: "Own render backend admission and selection.",
  owns: ["render backend admission and selection"], forbiddenResponsibilities: ["native handles", "authored world state"],
  requires, provides: RENDER_PROVIDER_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
