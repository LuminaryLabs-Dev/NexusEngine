import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "spatial-distortion-domain", domainPath: "n:spatial:distortion", parentDomainPath: "n:spatial", label: "Spatial Distortion",
  owns: ["coordinate mappings and domain deformation"], forbiddenResponsibilities: ["renderer execution", "asset production"],
  responsibility: "Coordinate mappings and domain deformation.",
  requires: ["n:spatial"], provides: ["n:spatial:distortion"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
