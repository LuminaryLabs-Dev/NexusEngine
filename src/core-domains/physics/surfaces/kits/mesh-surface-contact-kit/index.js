import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { meshSurfaceContact } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "mesh-surface-contact-kit");

export const createMeshSurfaceContactKit = defineCalculation(manifest, { evaluate: meshSurfaceContact });
