import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { transparentSort } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "transparent-sort-kit");

export function createTransparentSortKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: transparentSort }, config);
}
