import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:frame";
const requires = ["n:render", "render:frame-schema","render:surface","render:render-graph"];
const proofReferences = ["tests/core-domains/core-surface-frame-scene.mjs"];

export const RENDER_FRAME_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "frame-lifecycle-kit", domainPath, apiName: "renderFrameLifecycle", requires,
    responsibility: "Validate frame state transitions.",
    provides: ["n:render:frame", "render:frame-lifecycle"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-lifecycle-kit/index.js",
    exportName: "createFrameLifecycleKit", publicSubpath: "./domains/render/frame/frame-lifecycle"
  }),
  atomicKit({
    id: "frame-request-kit", domainPath, apiName: "renderFrameRequest", requires,
    responsibility: "Normalize a frame request.",
    provides: ["render:frame-request"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-request-kit/index.js",
    exportName: "createFrameRequestKit", publicSubpath: "./domains/render/frame/frame-request"
  }),
  atomicKit({
    id: "frame-context-kit", domainPath, apiName: "renderFrameContext", requires,
    responsibility: "Acquire a frame within a device generation.",
    provides: ["render:frame-context"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-context-kit/index.js",
    exportName: "createFrameContextKit", publicSubpath: "./domains/render/frame/frame-context"
  }),
  atomicKit({
    id: "frame-command-kit", domainPath, apiName: "renderFrameCommand", requires,
    responsibility: "Record an ordered draw command.",
    provides: ["render:frame-command"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-command-kit/index.js",
    exportName: "createFrameCommandKit", publicSubpath: "./domains/render/frame/frame-command"
  }),
  atomicKit({
    id: "frame-timing-kit", domainPath, apiName: "renderFrameTiming", requires,
    responsibility: "Calculate elapsed frame time.",
    provides: ["render:frame-timing"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-timing-kit/index.js",
    exportName: "createFrameTimingKit", publicSubpath: "./domains/render/frame/frame-timing"
  }),
  atomicKit({
    id: "frame-pacing-kit", domainPath, apiName: "renderFramePacing", requires,
    responsibility: "Compute a presentation deadline.",
    provides: ["render:frame-pacing"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-pacing-kit/index.js",
    exportName: "createFramePacingKit", publicSubpath: "./domains/render/frame/frame-pacing"
  }),
  atomicKit({
    id: "frame-budget-kit", domainPath, apiName: "renderFrameBudget", requires,
    responsibility: "Measure overrun against a refresh rate.",
    provides: ["render:frame-budget"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-budget-kit/index.js",
    exportName: "createFrameBudgetKit", publicSubpath: "./domains/render/frame/frame-budget"
  }),
  atomicKit({
    id: "frame-fence-kit", domainPath, apiName: "renderFrameFence", requires,
    responsibility: "Reject a stale completion fence.",
    provides: ["render:frame-fence"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-fence-kit/index.js",
    exportName: "createFrameFenceKit", publicSubpath: "./domains/render/frame/frame-fence"
  }),
  atomicKit({
    id: "frame-submit-kit", domainPath, apiName: "renderFrameSubmit", requires,
    responsibility: "Seal a frame for submission.",
    provides: ["render:frame-submit"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-submit-kit/index.js",
    exportName: "createFrameSubmitKit", publicSubpath: "./domains/render/frame/frame-submit"
  }),
  atomicKit({
    id: "frame-present-kit", domainPath, apiName: "renderFramePresent", requires,
    responsibility: "Present a completed frame once.",
    provides: ["render:frame-present"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-present-kit/index.js",
    exportName: "createFramePresentKit", publicSubpath: "./domains/render/frame/frame-present"
  }),
  atomicKit({
    id: "context-loss-kit", domainPath, apiName: "renderContextLoss", requires,
    responsibility: "Invalidate work on a lost device.",
    provides: ["render:context-loss"], proofReferences,
    module: "./src/core-domains/render/frame/kits/context-loss-kit/index.js",
    exportName: "createContextLossKit", publicSubpath: "./domains/render/frame/context-loss"
  }),
  atomicKit({
    id: "frame-recovery-kit", domainPath, apiName: "renderFrameRecovery", requires,
    responsibility: "Recover a lost context with a fresh generation.",
    provides: ["render:frame-recovery"], proofReferences,
    module: "./src/core-domains/render/frame/kits/frame-recovery-kit/index.js",
    exportName: "createFrameRecoveryKit", publicSubpath: "./domains/render/frame/frame-recovery"
  }),
]);

export const renderFrameSubdomainManifest = domainNode({
  id: "render-frame-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Frame", responsibility: "Sequence frame submission and device recovery.",
  owns: ["Sequence frame submission and device recovery"], forbiddenResponsibilities: ["platform handles and device ownership"],
  requires, provides: RENDER_FRAME_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
