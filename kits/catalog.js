import {spatialSimulationManifest} from "./simulation/spatial/manifest.js";
import { sceneRuntimeManifest } from './simulation/configured-scene-runtime-kit/manifest.js';
import { graphicsLanguageManifest } from './render/graphics-language-kit/manifest.js';
export const OPTIONAL_KIT_CATALOG = Object.freeze([graphicsLanguageManifest, sceneRuntimeManifest, spatialSimulationManifest]);
export async function installOptionalKit(engine, id, options = {}) {
  if (id === spatialSimulationManifest.id) {
    const {installSpatialSimulation} = await import("./simulation/spatial/index.js");
    return installSpatialSimulation(engine,options);
  }
  if (id === sceneRuntimeManifest.id) {
    const {installConfiguredSceneRuntime} = await import('./simulation/configured-scene-runtime-kit/index.js');
    return installConfiguredSceneRuntime(engine, options);
  }
  if (id !== graphicsLanguageManifest.id) throw Error(`Unknown optional kit: ${id}`);
  const { installGraphicsLanguage } = await import('./render/graphics-language-kit/index.js');
  const api = installGraphicsLanguage(engine, options);
  await api.ready;
  return api;
}

export const LANGUAGE_TOOLCHAINS_ENTRY='nexusengine/kits/build/language-toolchains';
export const IDE_ENTRY='nexusengine/kits/development/ide';

export { productionProviderManifest } from "./agent/production/manifest.js";
