import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { articulationTree } from "../../rig.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "articulation-tree-kit");

export function createArticulationTreeKit(config = {}) {
  return createPureOperationKit(manifest, { articulationTree }, config);
}
