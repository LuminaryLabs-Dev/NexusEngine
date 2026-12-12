import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { sceneSort } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "scene-sort-kit");

export function createSceneSortKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: sceneSort }, config);
}
