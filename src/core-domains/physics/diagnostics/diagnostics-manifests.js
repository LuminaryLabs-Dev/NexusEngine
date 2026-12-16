import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:diagnostics";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_DIAGNOSTICS_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "physics-body-report-kit", domainPath, apiName: "physicsBodyReport",
    requires: ["n:physics", "physics:body-registry"], provides: ["n:physics:diagnostics", "physics:body-report"],
    responsibility: "Expose filtered, detached body counts, status, revisions and motion summaries.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-body-report-kit/index.js", exportName: "createPhysicsBodyReportKit",
    publicSubpath: "./domains/physics/diagnostics/physics-body-report"
  }),
  atomicKit({
    id: "physics-contact-report-kit", domainPath, apiName: "physicsContactReport",
    requires: ["n:physics", "physics:contact-persistence"], provides: ["physics:contact-report"],
    responsibility: "Summarize active manifolds, sensors and contact transitions per tick.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-contact-report-kit/index.js", exportName: "createPhysicsContactReportKit",
    publicSubpath: "./domains/physics/diagnostics/physics-contact-report"
  }),
  atomicKit({
    id: "physics-query-report-kit", domainPath, apiName: "physicsQueryReport",
    requires: ["n:physics", "physics:ground-query"], provides: ["physics:query-report"],
    responsibility: "Report filtered hits, misses, unsupported shapes and cost without changing queries.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-query-report-kit/index.js", exportName: "createPhysicsQueryReportKit",
    publicSubpath: "./domains/physics/diagnostics/physics-query-report"
  }),
  atomicKit({
    id: "physics-capability-report-kit", domainPath, apiName: "physicsCapabilityReport",
    requires: ["n:physics", "physics:provider-contract"], provides: ["physics:capability-report"],
    responsibility: "Describe available, selected and missing capabilities with their origins.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-capability-report-kit/index.js", exportName: "createPhysicsCapabilityReportKit",
    publicSubpath: "./domains/physics/diagnostics/physics-capability-report"
  }),
  atomicKit({
    id: "physics-debug-descriptor-kit", domainPath, apiName: "physicsDebugDescriptor",
    requires: ["n:physics", "physics:body-report"], provides: ["physics:debug-descriptor"],
    responsibility: "Emit bounded portable debug primitives for poses, proxies and constraints.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-debug-descriptor-kit/index.js", exportName: "createPhysicsDebugDescriptorKit",
    publicSubpath: "./domains/physics/diagnostics/physics-debug-descriptor"
  }),
  atomicKit({
    id: "physics-error-report-kit", domainPath, apiName: "physicsErrorReport",
    requires: ["n:physics"], provides: ["physics:error-report"],
    responsibility: "Expose bounded structured errors with provenance and recovery status.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-error-report-kit/index.js", exportName: "createPhysicsErrorReportKit",
    publicSubpath: "./domains/physics/diagnostics/physics-error-report"
  }),
  atomicKit({
    id: "physics-performance-kit", domainPath, apiName: "physicsPerformance",
    requires: ["n:physics"], provides: ["physics:performance"],
    responsibility: "Measure complete host latency, worker queue time, transfer, allocation and phase costs.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-execution-benchmark.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-performance-kit/index.js", exportName: "createPhysicsPerformanceKit",
    publicSubpath: "./domains/physics/diagnostics/physics-performance"
  }),
  atomicKit({
    id: "physics-step-report-kit", domainPath, apiName: "physicsStepReport",
    requires: ["n:physics", "physics:step"], provides: ["physics:step-report"],
    responsibility: "Join tick identity, solver results, island costs, break counts and commit status.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-diagnostics.mjs"],
    module: "./src/core-domains/physics/diagnostics/kits/physics-step-report-kit/index.js", exportName: "createPhysicsStepReportKit",
    publicSubpath: "./domains/physics/diagnostics/physics-step-report"
  }),
]);

export const physicsDiagnosticsSubdomainManifest = domainNode({
  id: "physics-diagnostics-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Diagnostics",
  responsibility: "Report bounded evidence without feeding telemetry into solver state.", owns: ["Report bounded evidence without feeding telemetry into solver state."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_DIAGNOSTICS_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
