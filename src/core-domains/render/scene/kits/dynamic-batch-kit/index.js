import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { dynamicBatch } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "dynamic-batch-kit");

export const createDynamicBatchKit = defineCalculation(manifest, { evaluate: dynamicBatch });
