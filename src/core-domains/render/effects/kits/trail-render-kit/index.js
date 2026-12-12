import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { trailRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "trail-render-kit");

export function createTrailRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: trailRender }, config);
}
