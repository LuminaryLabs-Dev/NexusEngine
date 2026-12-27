import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { buoyancyQuery } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "buoyancy-query-kit");

export const createBuoyancyQueryKit = defineCalculation(manifest, { evaluate: buoyancyQuery });
