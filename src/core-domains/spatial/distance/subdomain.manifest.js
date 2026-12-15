import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "spatial-distance-domain", domainPath: "n:spatial:distance", parentDomainPath: "n:spatial", label: "Spatial Distance",
  owns: ["classified distance primitives and constructive operations"], forbiddenResponsibilities: ["renderer execution", "asset production"],
  responsibility: "Classified distance primitives and constructive operations.",
  requires: ["n:spatial"], provides: ["n:spatial:distance"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
