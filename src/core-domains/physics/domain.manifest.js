import { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS, physicsDiagnosticsSubdomainManifest } from "./diagnostics/diagnostics-manifests.js";
import { PHYSICS_PROVIDER_KIT_MANIFESTS, physicsProviderSubdomainManifest } from "./provider/provider-manifests.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS, physicsArticulationSubdomainManifest } from "./articulation/articulation-manifests.js";
import { PHYSICS_RECOVERY_KIT_MANIFESTS, physicsRecoverySubdomainManifest } from "./recovery/recovery-manifests.js";
import { PHYSICS_DETERMINISM_KIT_MANIFESTS, physicsDeterminismSubdomainManifest } from "./determinism/determinism-manifests.js";
import { PHYSICS_EXECUTION_KIT_MANIFESTS, physicsExecutionSubdomainManifest } from "./execution/execution-manifests.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS, physicsIntegrationSubdomainManifest } from "./integration/integration-manifests.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS, physicsSurfacesSubdomainManifest } from "./surfaces/surfaces-manifests.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS, physicsQueriesSubdomainManifest } from "./queries/queries-manifests.js";
import { PHYSICS_SOLVER_KIT_MANIFESTS, physicsSolverSubdomainManifest } from "./solver/solver-manifests.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS, physicsContactSubdomainManifest } from "./contact/contact-manifests.js";
import { defineCoreDomainManifest } from "../domain-manifest.js";
import { domainNode, manifestShell } from "../manifest-input.js";
import { PHYSICS_BODY_KIT_MANIFESTS } from "./body/body-manifests.js";
import physicsBodySubdomainManifest from "./body/subdomain.manifest.js";
import { PHYSICS_COLLIDER_KIT_MANIFESTS } from "./collider/collider-manifests.js";
import physicsColliderSubdomainManifest from "./collider/subdomain.manifest.js";
import { PHYSICS_CONSTRAINT_KIT_MANIFESTS } from "./constraints/constraints-manifests.js";
import physicsConstraintsSubdomainManifest from "./constraints/subdomain.manifest.js";
import { PHYSICS_CONTRACT_KIT_MANIFESTS } from "./contracts/contract-manifests.js";
import physicsContractsSubdomainManifest from "./contracts/subdomain.manifest.js";
import { PHYSICS_DETECTION_KIT_MANIFESTS } from "./detection/detection-manifests.js";
import physicsDetectionSubdomainManifest from "./detection/subdomain.manifest.js";
import { PHYSICS_LIFECYCLE_KIT_MANIFESTS } from "./lifecycle/lifecycle-manifests.js";
import physicsLifecycleSubdomainManifest from "./lifecycle/subdomain.manifest.js";
import { PHYSICS_MATERIAL_KIT_MANIFESTS } from "./material/material-manifests.js";
import physicsMaterialSubdomainManifest from "./material/subdomain.manifest.js";
import { PHYSICS_SHAPE_KIT_MANIFESTS } from "./shape/shape-manifests.js";
import physicsShapeSubdomainManifest from "./shape/subdomain.manifest.js";
import { PHYSICS_WORLD_KIT_MANIFESTS } from "./world/world-manifests.js";
import physicsWorldSubdomainManifest from "./world/subdomain.manifest.js";

const proof = ["tests/core-domains/core-physics-canonical-domain-contract-smoke.mjs"];

export const physicsDomainManifest = defineCoreDomainManifest(manifestShell({
  root: domainNode({
    id: "physics-domain",
    domainPath: "n:physics",
    label: "Physics",
    responsibility: "Own the canonical backend-neutral Physics boundary and compose its atomic capability subdomains.",
    owns: ["Physics domain identity", "Physics capability catalog", "provider-neutral Physics contracts"],
    forbiddenResponsibilities: ["concrete physics backend implementation", "renderer resources or frame submission", "input bindings", "gameplay damage or scoring"],
    requires: ["n:runtime"],
    provides: ["n:physics", "physics:domain-contract"],
    proofReferences: proof
  }),
  subdomains: [
    physicsDiagnosticsSubdomainManifest,
    physicsProviderSubdomainManifest,
    physicsArticulationSubdomainManifest,
    physicsRecoverySubdomainManifest,
    physicsDeterminismSubdomainManifest,
    physicsExecutionSubdomainManifest,
    physicsIntegrationSubdomainManifest,
    physicsContractsSubdomainManifest,
    physicsLifecycleSubdomainManifest,
    physicsBodySubdomainManifest,
    physicsShapeSubdomainManifest,
    physicsMaterialSubdomainManifest,
    physicsColliderSubdomainManifest,
    physicsDetectionSubdomainManifest, physicsContactSubdomainManifest, physicsSolverSubdomainManifest, physicsQueriesSubdomainManifest, physicsSurfacesSubdomainManifest,
    physicsConstraintsSubdomainManifest,
    physicsWorldSubdomainManifest
  ],
  publicEntry: { subpath: "./domains/physics", module: "./src/core-domains/physics/index.js" },
  publicEntries: [
    { domainPath: "n:physics:diagnostics", subpath: "./domains/physics/diagnostics", module: "./src/core-domains/physics/diagnostics/index.js" },
    { domainPath: "n:physics:provider", subpath: "./domains/physics/provider", module: "./src/core-domains/physics/provider/index.js" },
    { domainPath: "n:physics:articulation", subpath: "./domains/physics/articulation", module: "./src/core-domains/physics/articulation/index.js" },
    { domainPath: "n:physics:recovery", subpath: "./domains/physics/recovery", module: "./src/core-domains/physics/recovery/index.js" },
    { domainPath: "n:physics:determinism", subpath: "./domains/physics/determinism", module: "./src/core-domains/physics/determinism/index.js" },
    { domainPath: "n:physics:execution", subpath: "./domains/physics/execution", module: "./src/core-domains/physics/execution/index.js" },
    { domainPath: "n:physics:integration", subpath: "./domains/physics/integration", module: "./src/core-domains/physics/integration/index.js" },
    { domainPath: "n:physics:contracts", subpath: "./domains/physics/contracts", module: "./src/core-domains/physics/contracts/index.js" },
    { domainPath: "n:physics:lifecycle", subpath: "./domains/physics/lifecycle", module: "./src/core-domains/physics/lifecycle/index.js" },
    { domainPath: "n:physics:body", subpath: "./domains/physics/body", module: "./src/core-domains/physics/body/index.js" },
    { domainPath: "n:physics:shape", subpath: "./domains/physics/shape", module: "./src/core-domains/physics/shape/index.js" },
    { domainPath: "n:physics:material", subpath: "./domains/physics/material", module: "./src/core-domains/physics/material/index.js" },
    { domainPath: "n:physics:collider", subpath: "./domains/physics/collider", module: "./src/core-domains/physics/collider/index.js" },
    { domainPath: "n:physics:surfaces", subpath: "./domains/physics/surfaces", module: "./src/core-domains/physics/surfaces/index.js" },
    { domainPath: "n:physics:queries", subpath: "./domains/physics/queries", module: "./src/core-domains/physics/queries/index.js" },
    { domainPath: "n:physics:solver", subpath: "./domains/physics/solver", module: "./src/core-domains/physics/solver/index.js" },
    { domainPath: "n:physics:contact", subpath: "./domains/physics/contact", module: "./src/core-domains/physics/contact/index.js" },
    { domainPath: "n:physics:detection", subpath: "./domains/physics/detection", module: "./src/core-domains/physics/detection/index.js" },
    { domainPath: "n:physics:constraints", subpath: "./domains/physics/constraints", module: "./src/core-domains/physics/constraints/index.js" },
    { domainPath: "n:physics:world", subpath: "./domains/physics/world", module: "./src/core-domains/physics/world/index.js" }
  ],
  publicKits: [
    ...PHYSICS_DIAGNOSTICS_KIT_MANIFESTS,
    ...PHYSICS_PROVIDER_KIT_MANIFESTS,
    ...PHYSICS_ARTICULATION_KIT_MANIFESTS,
    ...PHYSICS_RECOVERY_KIT_MANIFESTS,
    ...PHYSICS_DETERMINISM_KIT_MANIFESTS,
    ...PHYSICS_EXECUTION_KIT_MANIFESTS,
    ...PHYSICS_INTEGRATION_KIT_MANIFESTS,
    ...PHYSICS_CONTRACT_KIT_MANIFESTS,
    ...PHYSICS_LIFECYCLE_KIT_MANIFESTS,
    ...PHYSICS_BODY_KIT_MANIFESTS,
    ...PHYSICS_SHAPE_KIT_MANIFESTS,
    ...PHYSICS_MATERIAL_KIT_MANIFESTS,
    ...PHYSICS_COLLIDER_KIT_MANIFESTS,
    ...PHYSICS_DETECTION_KIT_MANIFESTS, ...PHYSICS_CONTACT_KIT_MANIFESTS, ...PHYSICS_SOLVER_KIT_MANIFESTS, ...PHYSICS_QUERIES_KIT_MANIFESTS, ...PHYSICS_SURFACES_KIT_MANIFESTS,
    ...PHYSICS_CONSTRAINT_KIT_MANIFESTS,
    ...PHYSICS_WORLD_KIT_MANIFESTS
  ]
}));

export default physicsDomainManifest;
