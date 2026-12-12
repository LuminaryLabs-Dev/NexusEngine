import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { groundQuery } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "ground-query-kit");

export function createGroundQueryKit(config = {}) {
  return createPureOperationKit(manifest, { query: groundQuery }, config);
}
