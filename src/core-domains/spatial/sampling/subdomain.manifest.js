import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "spatial-sampling-domain", domainPath: "n:spatial:sampling", parentDomainPath: "n:spatial", label: "Spatial Sampling",
  owns: ["bounded point, grid, volume and stream sampling"], forbiddenResponsibilities: ["renderer execution", "asset production"],
  responsibility: "Bounded point, grid, volume and stream sampling.",
  requires: ["n:spatial"], provides: ["n:spatial:sampling"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
