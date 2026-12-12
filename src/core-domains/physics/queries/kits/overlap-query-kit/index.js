import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { overlapQuery } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "overlap-query-kit");

export function createOverlapQueryKit(config = {}) {
  return createPureOperationKit(manifest, { query: overlapQuery }, config);
}
