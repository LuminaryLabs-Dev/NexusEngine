import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { instanceBatch } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "instance-batch-kit");

export const createInstanceBatchKit = defineCalculation(manifest, { evaluate: instanceBatch });
