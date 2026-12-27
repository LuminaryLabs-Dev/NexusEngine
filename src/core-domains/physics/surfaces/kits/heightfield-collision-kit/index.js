import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { heightfieldCollision, prepareHeightfield } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "heightfield-collision-kit");

export const createHeightfieldCollisionKit = defineCalculation(manifest, { evaluate: heightfieldCollision, prepare: prepareHeightfield });
