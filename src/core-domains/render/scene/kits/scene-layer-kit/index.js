import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { sceneLayer } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "scene-layer-kit");

export const createSceneLayerKit = defineCalculation(manifest, { evaluate: sceneLayer });
