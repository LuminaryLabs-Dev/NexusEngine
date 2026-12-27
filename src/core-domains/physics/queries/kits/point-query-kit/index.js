import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { pointQuery } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "point-query-kit");

export const createPointQueryKit = defineCalculation(manifest, { query: pointQuery });
