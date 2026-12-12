import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { buoyancyQuery } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "buoyancy-query-kit");

export function createBuoyancyQueryKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: buoyancyQuery }, config);
}
