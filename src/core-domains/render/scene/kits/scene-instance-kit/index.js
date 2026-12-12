import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { sceneInstance } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "scene-instance-kit");

export function createSceneInstanceKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: sceneInstance }, config);
}
