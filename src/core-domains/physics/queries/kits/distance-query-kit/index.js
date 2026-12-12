import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { distanceQuery } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "distance-query-kit");

export function createDistanceQueryKit(config = {}) {
  return createPureOperationKit(manifest, { query: distanceQuery }, config);
}
