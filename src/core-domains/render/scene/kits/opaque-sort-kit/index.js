import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { opaqueSort } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "opaque-sort-kit");

export const createOpaqueSortKit = defineCalculation(manifest, { evaluate: opaqueSort });
