export { createResolutionControl } from "../frame/frame.js";
import { presentationPasses } from "./execution.js";
import { displayColor } from "../postprocess/operations.js";
import { check, scalar } from "../execution-values.js";

export function createQualityProfile(config = {}) {
  const reflections=config.reflections===undefined?"auto":config.reflections;
  check(["off","auto","on"].includes(reflections),"Expected off, auto or on for reflections");
  return Object.freeze({
    reflections,
    id: config.id ?? "quality-profile",
    renderScale: Number(config.renderScale ?? 1),
    shadows: config.shadows ?? "auto",
    effects: config.effects ?? "auto",
    lodBias: Number(config.lodBias ?? 0),
    metadata: Object.freeze({ ...(config.metadata ?? {}) })
  });
}

// Inherit fields only within presentation settings. Lists are complete choices,
// including [] for a deliberately unlit scene. Never merge gameplay state.
export function inheritAppearance(base, patch) {
  const record = value => value != null && typeof value === "object" && !Array.isArray(value);
  if (!record(base) || !record(patch)) return structuredClone(patch === undefined ? base : patch);
  const result = {...base};
  for (const [name,value] of Object.entries(patch)) {
    const prior = Object.hasOwn(base,name) ? base[name] : undefined;
    Object.defineProperty(result,name,{value:inheritAppearance(prior,value),
      enumerable:true, configurable:true, writable:true});
  }
  return result;
}

function enabled(value, fallback) {
  if (value === undefined || value === "auto") return fallback;
  check(typeof value === "boolean", "Expected true, false or auto for quality switch");
  return value;
}

// Resolve once per view. Auto settings are decisions about presentation only.
export function resolveRenderProfile(settings = {}) {
  const q = settings.quality ?? {};
  check(typeof q === "object" && !Array.isArray(q), "Expected quality settings");
  const base = createQualityProfile(q);
  const effects = enabled(base.effects,true);
  const shadows = enabled(base.shadows,true);
  const shadowSize = q.shadowSize ?? 1024;
  check([256,512,1024,2048,4096].includes(shadowSize),"Invalid shadow map size");
  const gain = q.gain ?? [1,1,1];
  check(Array.isArray(gain) && gain.length === 3 && gain.every(v=>Number.isFinite(v)&&v>=0),
    "Expected three nonnegative color gains");
  const toneMapping = q.toneMapping ?? "aces";
  check(["aces","linear","none"].includes(toneMapping),"Unknown tone mapping");
  const strength = (v,fallback) => v===false ? 0 : v===true ? fallback : scalar(v ?? (effects ? fallback : 0),0,1);
  const ambientOcclusion = strength(q.ambientOcclusion,0.23);
  const bloom = strength(q.bloom,0.09);
  const environment=scalar(q.environment ?? (settings.lights === undefined ? 0.58 : 0),0);
  const contactShadows=shadows ? strength(q.contactShadows,.36) : 0;
  // Studio illumination and local scene captures are independent. Authored
  // lights do not need a second sky to be visible in polished surfaces.
  const trace=strength(q.screenSpaceReflections??(environment>0?undefined:false),.32);
  const local=strength(q.probeStrength??(base.reflections==="on"?true:undefined),.55);
  const screenSpaceReflections=base.reflections==="off"?0:trace;
  const probeStrength=base.reflections==="off"?0:local;
  const cascades=q.cascades??"auto";
  check([true,false,"auto"].includes(cascades),"Expected a cascades switch");
  const detailSeed=scalar(q.detailSeed??0,0,4294967295);
  check(Number.isInteger(detailSeed),"Expected an integer detail seed");
  return Object.freeze({...base,shadows,shadowSize,effects,ambientOcclusion,bloom,environment,
    indirect:scalar(q.indirect??(settings.lights===undefined ? (settings.lighting===false||settings.lighting?.enabled===false ? .22 : .72) : 0),0,1),
    surfaceDetail:scalar(q.surfaceDetail??.12,0,1),detailSeed,
    shadowSoftness:scalar(q.shadowSoftness??2.4,0,8),cascades,contactShadows,screenSpaceReflections,probeStrength,
    toneMapping, gain:Object.freeze([...gain]), passes:presentationPasses({ambientOcclusion,contactShadows,screenSpaceReflections,bloom,gain,toneMapping}),
    antialias:enabled(q.antialias,true), smooth:enabled(q.smooth,true),
    adaptive:enabled(q.adaptive,q.renderScale==null),
    targetFps:scalar(q.targetFps ?? 60,1,240),renderScale:scalar(base.renderScale,0.25,2),
    pixelRatioLimit:scalar(q.pixelRatioLimit ?? 2,0.5,4),
    background:settings.backgroundColor ?? "#182432",
    exposure:scalar(settings.exposure ?? 0.95,0)
  });
}

export { displayColor };
