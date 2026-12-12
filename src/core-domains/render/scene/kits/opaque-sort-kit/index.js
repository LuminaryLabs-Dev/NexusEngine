import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_SCENE_KIT_MANIFESTS } from "../../scene-manifests.js";
import { opaqueSort } from "../../scene.js";

const manifest = RENDER_SCENE_KIT_MANIFESTS.find(entry => entry.id === "opaque-sort-kit");

export function createOpaqueSortKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: opaqueSort }, config);
}
