import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_SURFACES_KIT_MANIFESTS } from "../../surfaces-manifests.js";
import { dragResponse } from "../../surfaces.js";

const manifest = PHYSICS_SURFACES_KIT_MANIFESTS.find(entry => entry.id === "drag-response-kit");

export const createDragResponseKit = defineCalculation(manifest, { evaluate: dragResponse });
