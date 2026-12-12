import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { terrainCollision } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "terrain-collision-kit");

export function createTerrainCollisionKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: terrainCollision }, config);
}
