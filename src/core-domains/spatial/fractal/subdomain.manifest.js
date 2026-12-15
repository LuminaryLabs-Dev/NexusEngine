import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "spatial-fractal-domain", domainPath: "n:spatial:fractal", parentDomainPath: "n:spatial", label: "Spatial Fractal",
  owns: ["weighted multiscale scalar compositions"], forbiddenResponsibilities: ["renderer execution", "asset production"],
  responsibility: "Weighted multiscale scalar compositions.",
  requires: ["n:spatial"], provides: ["n:spatial:fractal"], proofReferences: ["src/core-domains/spatial/tests/procedural.mjs"]
});
