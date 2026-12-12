import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { dragResponse } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "drag-response-kit");

export function createDragResponseKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: dragResponse }, config);
}
