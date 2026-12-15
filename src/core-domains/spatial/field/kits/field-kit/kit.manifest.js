import { atomicKit } from "../../../../manifest-input.js";
export default atomicKit({
  id: "spatial-field-kit", domainPath: "n:spatial:field", apiName: "spatialField",
  module: "./src/core-domains/spatial/field/kits/field-kit/index.js", exportName: "createSpatialFieldKit",
  publicSubpath: "./domains/spatial/field",
  responsibility: "Scalar and vector fields and differential operators.",
  requires: ["n:spatial"], provides: ["n:spatial:field"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
