import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { shadowCaster } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "shadow-caster-kit");

export const createShadowCasterKit = defineCalculation(manifest, { evaluate: shadowCaster });
