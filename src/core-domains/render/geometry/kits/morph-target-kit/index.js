import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { morphTarget } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "morph-target-kit");

export function createMorphTargetKit(config = {}) {
  return createPureOperationKit(manifest, { apply: morphTarget }, config);
}
