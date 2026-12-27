import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { staticBatch } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "static-batch-kit");

export const createStaticBatchKit = defineCalculation(manifest, { evaluate: staticBatch });
