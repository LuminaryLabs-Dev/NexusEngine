import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { queryFilter } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "query-filter-kit");

export function createQueryFilterKit(config = {}) {
  return createPureOperationKit(manifest, { query: queryFilter }, config);
}
