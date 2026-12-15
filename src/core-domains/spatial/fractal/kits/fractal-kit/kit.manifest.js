import { atomicKit } from "../../../../manifest-input.js";
export default atomicKit({
  id: "spatial-fractal-kit", domainPath: "n:spatial:fractal", apiName: "spatialFractal",
  module: "./src/core-domains/spatial/fractal/kits/fractal-kit/index.js", exportName: "createSpatialFractalKit",
  publicSubpath: "./domains/spatial/fractal",
  responsibility: "Weighted multiscale scalar compositions.",
  requires: ["n:spatial"], provides: ["n:spatial:fractal"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
