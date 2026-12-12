import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { cloudRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "cloud-render-kit");

export function createCloudRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: cloudRender }, config);
}
