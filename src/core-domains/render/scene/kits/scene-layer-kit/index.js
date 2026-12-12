import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { sceneLayer } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "scene-layer-kit");

export function createSceneLayerKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: sceneLayer }, config);
}
