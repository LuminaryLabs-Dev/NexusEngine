import { atomicKit } from "../../../../manifest-input.js";
export default atomicKit({
  id: "spatial-noise-kit", domainPath: "n:spatial:noise", apiName: "spatialNoise",
  module: "./src/core-domains/spatial/noise/kits/noise-kit/index.js", exportName: "createSpatialNoiseKit",
  publicSubpath: "./domains/spatial/noise",
  responsibility: "Seeded lattice, simplex and cellular noise.",
  requires: ["n:spatial"], provides: ["n:spatial:noise"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
