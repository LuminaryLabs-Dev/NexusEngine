import { atomicKit } from "../../../../manifest-input.js";

export default atomicKit({
  id: "particle-system-kit",
  domainPath: "n:simulation:particles",
  apiName: "particleSystem",
  responsibility: "Own deterministic particle life, nested effect instances and tick-triggered events.",
  requires: ["n:simulation", "n:spatial", "spatial:vector-math"],
  provides: ["n:simulation:particles", "simulation:particle-system"],
  module: "./src/core-domains/simulation/particles/kits/particle-system-kit/index.js",
  exportName: "createParticleSystemKit",
  publicSubpath: "./domains/simulation/particles",
  proofReferences: ["src/core-domains/simulation/tests/particle-system.mjs"]
});
