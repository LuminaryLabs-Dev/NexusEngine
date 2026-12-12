import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { particleRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "particle-render-kit");

export function createParticleRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: particleRender }, config);
}
