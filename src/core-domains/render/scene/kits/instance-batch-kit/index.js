import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { instanceBatch } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "instance-batch-kit");

export function createInstanceBatchKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: instanceBatch }, config);
}
