import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { renderOrder } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "render-order-kit");

export function createRenderOrderKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderOrder }, config);
}
