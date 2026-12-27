import { atomicKit } from "../../../../manifest-input.js";

export default atomicKit({
  stateless: true, id: "narrow-phase-kit",
  responsibility: "Dispatch supported analytic and convex algorithms into one portable collision result.",
  domainPath: "n:physics:detection",
  apiName: "physicsNarrowPhase",
  provides: ["physics:narrow-phase"],
  module: "./src/core-domains/physics/detection/kits/narrow-phase-kit/index.js",
  exportName: "createNarrowPhaseKit",
  publicSubpath: "./domains/physics/detection/narrow-phase",
  proofReferences: ["tests/core-domains/core-physics-detection-smoke.mjs"]
});
