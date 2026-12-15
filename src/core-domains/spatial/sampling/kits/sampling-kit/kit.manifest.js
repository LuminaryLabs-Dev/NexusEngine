import { atomicKit } from "../../../../manifest-input.js";
export default atomicKit({
  id: "spatial-sampling-kit", domainPath: "n:spatial:sampling", apiName: "spatialSampling",
  module: "./src/core-domains/spatial/sampling/kits/sampling-kit/index.js", exportName: "createSpatialSamplingKit",
  publicSubpath: "./domains/spatial/sampling",
  responsibility: "Bounded point, grid, volume and stream sampling.",
  requires: ["n:spatial"], provides: ["n:spatial:sampling"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
