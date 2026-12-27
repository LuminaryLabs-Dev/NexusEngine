import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { surfaceClassification } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "surface-classification-kit");

export const createSurfaceClassificationKit = defineCalculation(manifest, { evaluate: surfaceClassification });
