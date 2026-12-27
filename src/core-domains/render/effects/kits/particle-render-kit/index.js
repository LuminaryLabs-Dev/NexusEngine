import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_EFFECTS_KIT_MANIFESTS } from "../../effects-manifests.js";
import { particleRender, particleAppearance } from "../../effects.js";

const manifest = RENDER_EFFECTS_KIT_MANIFESTS.find(entry => entry.id === "particle-render-kit");

export const createParticleRenderKit = defineCalculation(manifest, { evaluate: particleRender, appearance: particleAppearance }, [
    {id:"particles.appearance",method:"appearance",inputs:{particle:"object",tickSeconds:"number"},output:"style",type:"object"}
  ]);
