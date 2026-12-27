import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { areaLight } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "area-light-kit");

export const createAreaLightKit = defineCalculation(manifest, { evaluate: areaLight });
