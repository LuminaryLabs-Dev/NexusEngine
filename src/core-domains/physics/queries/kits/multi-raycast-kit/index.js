import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { multiRaycast } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "multi-raycast-kit");

export function createMultiRaycastKit(config = {}) {
  return createPureOperationKit(manifest, { query: multiRaycast }, config);
}
