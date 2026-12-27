import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_QUERIES_KIT_MANIFESTS } from "../../queries-manifests.js";
import { raycast } from "../../queries.js";

const manifest = PHYSICS_QUERIES_KIT_MANIFESTS.find(entry => entry.id === "raycast-kit");

export const createRaycastKit = defineCalculation(manifest, { query: raycast });
