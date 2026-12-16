import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_ARTICULATION_KIT_MANIFESTS } from "../../articulation-manifests.js";
import { compileArticulation } from "../../rig.js";
import { articulatedBody } from "../../dynamics.js";

const manifest = PHYSICS_ARTICULATION_KIT_MANIFESTS.find(entry => entry.id === "articulated-body-kit");

export function createArticulatedBodyKit(config = {}) {
  return createPureOperationKit(manifest, { articulatedBody, compileArticulation }, config);
}
