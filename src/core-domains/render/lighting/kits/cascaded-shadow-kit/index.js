import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { cascadedShadow } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "cascaded-shadow-kit");

export const createCascadedShadowKit = defineCalculation(manifest, { evaluate: cascadedShadow });
