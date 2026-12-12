import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { terrainRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "terrain-render-kit");

export function createTerrainRenderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: terrainRender }, config);
}
