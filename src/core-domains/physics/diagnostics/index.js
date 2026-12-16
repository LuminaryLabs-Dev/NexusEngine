import { createPhysicsBodyReportKit } from "./kits/physics-body-report-kit/index.js";
import { createPhysicsContactReportKit } from "./kits/physics-contact-report-kit/index.js";
import { createPhysicsQueryReportKit } from "./kits/physics-query-report-kit/index.js";
import { createPhysicsCapabilityReportKit } from "./kits/physics-capability-report-kit/index.js";
import { createPhysicsDebugDescriptorKit } from "./kits/physics-debug-descriptor-kit/index.js";
import { createPhysicsErrorReportKit } from "./kits/physics-error-report-kit/index.js";
import { createPhysicsPerformanceKit } from "./kits/physics-performance-kit/index.js";
import { createPhysicsStepReportKit } from "./kits/physics-step-report-kit/index.js";

export {
  createPhysicsBodyReportKit,
  createPhysicsContactReportKit,
  createPhysicsQueryReportKit,
  createPhysicsCapabilityReportKit,
  createPhysicsDebugDescriptorKit,
  createPhysicsErrorReportKit,
  createPhysicsPerformanceKit,
  createPhysicsStepReportKit
};
export { PHYSICS_DIAGNOSTICS_KIT_MANIFESTS, physicsDiagnosticsSubdomainManifest } from "./diagnostics-manifests.js";
export { bodyReport } from "./reports.js";
export { contactReport } from "./reports.js";
export { queryReport } from "./reports.js";
export { capabilityReport } from "./reports.js";
export { debugDescriptors } from "./reports.js";
export { createErrorReport } from "./reports.js";
export { createProfiler, summarizeSamples } from "./reports.js";
export { stepReport } from "./reports.js";

export function createPhysicsDiagnosticsDomain(config = {}) {
  return [
    createPhysicsBodyReportKit(config.bodyReport),
    createPhysicsContactReportKit(config.contactReport),
    createPhysicsQueryReportKit(config.queryReport),
    createPhysicsCapabilityReportKit(config.capabilityReport),
    createPhysicsDebugDescriptorKit(config.debugDescriptor),
    createPhysicsErrorReportKit(config.errorReport),
    createPhysicsPerformanceKit(config.performance),
    createPhysicsStepReportKit(config.stepReport)
  ];
}
