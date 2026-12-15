import { atomicKit } from "../../../../manifest-input.js";
export default atomicKit({
  id: "spatial-distortion-kit", domainPath: "n:spatial:distortion", apiName: "spatialDistortion",
  module: "./src/core-domains/spatial/distortion/kits/distortion-kit/index.js", exportName: "createSpatialDistortionKit",
  publicSubpath: "./domains/spatial/distortion",
  responsibility: "Coordinate mappings and domain deformation.",
  requires: ["n:spatial"], provides: ["n:spatial:distortion"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
