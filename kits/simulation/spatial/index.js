import {spatialCompute} from "./compute.js";
import {spatialFactory} from "./factory.js";
import {spatialTerrain} from "./environment.js";
export * from "./compute.js";
export * from "./factory.js";
export * from "./environment.js";
export * from "./manifest.js";

export function installSpatialSimulation(engine,{revision,providers}={}) {
  if (!engine.n?.spatial?.restore) throw new Error("Install procedural Spatial first");
  const factory = spatialFactory(revision), compute = spatialCompute(providers);
  return {factory,compute,terrain(definition,options) {
    if (!engine.n.proceduralGeneration) throw new Error("Install World Generation for terrain");
    return spatialTerrain(engine.n.proceduralGeneration,definition,options);
  },dispose:()=>compute.dispose()};
}
