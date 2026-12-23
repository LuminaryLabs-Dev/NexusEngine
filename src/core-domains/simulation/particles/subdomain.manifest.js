import { domainNode } from "../../manifest-input.js";
export default domainNode({
  id: "simulation-particles-domain", parentDomainPath: "n:simulation",
  domainPath: "n:simulation:particles", label: "Particles",
  responsibility: "Own portable particle state, emission, fixed ticks and nested activation.",
  owns: ["particle state", "emitter schedules", "nested instance identity", "activation events"],
  forbiddenResponsibilities: ["renderer compositing", "geometry generation", "physics solving", "GPU ownership", "factory scheduling"],
  requires: ["n:simulation", "n:spatial", "spatial:vector-math"],
  provides: ["n:simulation:particles", "simulation:particle-system"],
  proofReferences: ["src/core-domains/simulation/tests/particle-system.mjs"]
});
