import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "spatial-field-domain", domainPath: "n:spatial:field", parentDomainPath: "n:spatial", label: "Spatial Field",
  owns: ["scalar and vector fields and differential operators"], forbiddenResponsibilities: ["renderer execution", "asset production"],
  responsibility: "Scalar and vector fields and differential operators.",
  requires: ["n:spatial"], provides: ["n:spatial:field"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
