import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { sceneBatch } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "scene-batch-kit");

export function createSceneBatchKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: sceneBatch }, config);
}
