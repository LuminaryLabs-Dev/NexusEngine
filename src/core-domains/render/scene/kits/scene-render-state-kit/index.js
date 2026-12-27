import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { sceneRenderState } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "scene-render-state-kit");

export const createSceneRenderStateKit = defineCalculation(manifest, { evaluate: sceneRenderState });
