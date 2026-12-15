import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "spatial-noise-domain", domainPath: "n:spatial:noise", parentDomainPath: "n:spatial", label: "Spatial Noise",
  owns: ["seeded lattice, simplex and cellular noise"], forbiddenResponsibilities: ["renderer execution", "asset production"],
  responsibility: "Seeded lattice, simplex and cellular noise.",
  requires: ["n:spatial"], provides: ["n:spatial:noise"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
