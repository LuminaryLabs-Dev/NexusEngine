import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { shapecast } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "shapecast-kit");

export function createShapecastKit(config = {}) {
  return createPureOperationKit(manifest, { query: shapecast }, config);
}
