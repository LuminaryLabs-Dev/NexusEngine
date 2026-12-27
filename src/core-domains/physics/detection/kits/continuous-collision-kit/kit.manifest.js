import { atomicKit } from "../../../../manifest-input.js";

export default atomicKit({
  stateless: true, id: "continuous-collision-kit",
  responsibility: "Compute exact linear sphere-sphere time of impact and reject unsupported sweep pairs.",
  domainPath: "n:physics:detection",
  apiName: "physicsContinuousCollision",
  provides: ["physics:continuous-collision"],
  module: "./src/core-domains/physics/detection/kits/continuous-collision-kit/index.js",
  exportName: "createContinuousCollisionKit",
  publicSubpath: "./domains/physics/detection/continuous-collision",
  proofReferences: ["tests/core-domains/core-physics-detection-smoke.mjs"]
});
