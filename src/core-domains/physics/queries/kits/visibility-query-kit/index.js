import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { visibilityQuery } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "visibility-query-kit");

export const createVisibilityQueryKit = defineCalculation(manifest, { query: visibilityQuery });
