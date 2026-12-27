import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { terrainCollision } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "terrain-collision-kit");

export const createTerrainCollisionKit = defineCalculation(manifest, { evaluate: terrainCollision });
