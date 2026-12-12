import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { closestPointQuery } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "closest-point-query-kit");

export function createClosestPointQueryKit(config = {}) {
  return createPureOperationKit(manifest, { query: closestPointQuery }, config);
}
