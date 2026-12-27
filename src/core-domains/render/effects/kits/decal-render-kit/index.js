import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { decalRender } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "decal-render-kit");

export const createDecalRenderKit = defineCalculation(manifest, { evaluate: decalRender });
