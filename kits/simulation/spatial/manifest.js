export const spatialSimulationManifest = Object.freeze({
  id:"spatial-simulation",version:"1.0.0",domainPath:"n:simulation",optional:true,
  publicSubpath:"nexusengine/kits/simulation/spatial",source:"kits/simulation/spatial/index.js",
  factory:"installSpatialSimulation",requires:["n:spatial"],provides:["simulation:spatial"],
  ownership:{core:"Spatial operation definitions, dispatch contracts, force and material records",
    kit:"Cross-domain terrain, field, compute, manufacturing and material adapters"},
  proof:["tests/spatial-consumers.mjs","tests/spatial-providers.mjs"]
});
