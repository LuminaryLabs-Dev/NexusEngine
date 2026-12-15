import { atomicKit } from "../../../../manifest-input.js";
export default atomicKit({
  id: "spatial-distance-kit", domainPath: "n:spatial:distance", apiName: "spatialDistance",
  module: "./src/core-domains/spatial/distance/kits/distance-kit/index.js", exportName: "createSpatialDistanceKit",
  publicSubpath: "./domains/spatial/distance",
  responsibility: "Classified distance primitives and constructive operations.",
  requires: ["n:spatial"], provides: ["n:spatial:distance"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
