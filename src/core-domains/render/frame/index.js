export { createFrameSession, frameBudget } from "./frame.js";
import { createFrameLifecycleKit } from "./kits/frame-lifecycle-kit/index.js";
import { createFrameRequestKit } from "./kits/frame-request-kit/index.js";
import { createFrameContextKit } from "./kits/frame-context-kit/index.js";
import { createFrameCommandKit } from "./kits/frame-command-kit/index.js";
import { createFrameTimingKit } from "./kits/frame-timing-kit/index.js";
import { createFramePacingKit } from "./kits/frame-pacing-kit/index.js";
import { createFrameBudgetKit } from "./kits/frame-budget-kit/index.js";
import { createFrameFenceKit } from "./kits/frame-fence-kit/index.js";
import { createFrameSubmitKit } from "./kits/frame-submit-kit/index.js";
import { createFramePresentKit } from "./kits/frame-present-kit/index.js";
import { createContextLossKit } from "./kits/context-loss-kit/index.js";
import { createFrameRecoveryKit } from "./kits/frame-recovery-kit/index.js";

export {
  createFrameLifecycleKit,
  createFrameRequestKit,
  createFrameContextKit,
  createFrameCommandKit,
  createFrameTimingKit,
  createFramePacingKit,
  createFrameBudgetKit,
  createFrameFenceKit,
  createFrameSubmitKit,
  createFramePresentKit,
  createContextLossKit,
  createFrameRecoveryKit
};
export { RENDER_FRAME_KIT_MANIFESTS, renderFrameSubdomainManifest } from "./frame-manifests.js";

export function createRenderFrameDomain(config = {}) {
  return [
    createFrameLifecycleKit(config.frameLifecycle),
    createFrameRequestKit(config.frameRequest),
    createFrameContextKit(config.frameContext),
    createFrameCommandKit(config.frameCommand),
    createFrameTimingKit(config.frameTiming),
    createFramePacingKit(config.framePacing),
    createFrameBudgetKit(config.frameBudget),
    createFrameFenceKit(config.frameFence),
    createFrameSubmitKit(config.frameSubmit),
    createFramePresentKit(config.framePresent),
    createContextLossKit(config.contextLoss),
    createFrameRecoveryKit(config.frameRecovery)
  ];
}
