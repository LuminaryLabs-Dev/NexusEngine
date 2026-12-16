import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:articulation";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_ARTICULATION_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "articulation-tree-kit", domainPath, apiName: "physicsArticulationTree",
    requires: ["n:physics"], provides: ["n:physics:articulation", "physics:articulation-tree"],
    responsibility: "Build stable parent and child traversal per supported tree.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/articulation-tree-kit/index.js", exportName: "createArticulationTreeKit",
    publicSubpath: "./domains/physics/articulation/articulation-tree"
  }),
  atomicKit({
    id: "articulation-registry-kit", domainPath, apiName: "physicsArticulationRegistry",
    requires: ["n:physics", "physics:articulation-tree", "physics:constraint-registry", "physics:body-registry"], provides: ["physics:articulation-registry"],
    responsibility: "Bind articulation IDs and generations to the existing body and constraint registries.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/articulation-registry-kit/index.js", exportName: "createArticulationRegistryKit",
    publicSubpath: "./domains/physics/articulation/articulation-registry"
  }),
  atomicKit({
    id: "articulated-body-kit", domainPath, apiName: "physicsArticulatedBody",
    requires: ["n:physics", "physics:articulation-tree", "physics:articulation-registry", "physics:island", "physics:body-registry", "physics:constraint-registry"], provides: ["physics:articulated-body"],
    responsibility: "Compile validated links into existing coupled islands. Resolve mass and inertia explicitly.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/articulated-body-kit/index.js", exportName: "createArticulatedBodyKit",
    publicSubpath: "./domains/physics/articulation/articulated-body"
  }),
  atomicKit({
    id: "inverse-dynamics-kit", domainPath, apiName: "physicsInverseDynamics",
    requires: ["n:physics", "physics:articulated-body"], provides: ["physics:inverse-dynamics"],
    responsibility: "Compute required joint efforts by forward kinematics and reverse force accumulation on supported trees.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/inverse-dynamics-kit/index.js", exportName: "createInverseDynamicsKit",
    publicSubpath: "./domains/physics/articulation/inverse-dynamics"
  }),
  atomicKit({
    id: "joint-state-kit", domainPath, apiName: "physicsJointState",
    requires: ["n:physics", "physics:constraint-registry"], provides: ["physics:joint-state"],
    responsibility: "Derive local position, angular or linear rate and effort from committed joint frames.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/joint-state-kit/index.js", exportName: "createJointStateKit",
    publicSubpath: "./domains/physics/articulation/joint-state"
  }),
  atomicKit({
    id: "joint-limit-kit", domainPath, apiName: "physicsJointLimit",
    requires: ["n:physics", "physics:joint-state"], provides: ["physics:joint-limit"],
    responsibility: "Use existing limit descriptors and projection for per-joint bounds.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/joint-limit-kit/index.js", exportName: "createJointLimitKit",
    publicSubpath: "./domains/physics/articulation/joint-limit"
  }),
  atomicKit({
    id: "joint-motor-kit", domainPath, apiName: "physicsJointMotor",
    requires: ["n:physics", "physics:joint-state"], provides: ["physics:joint-motor"],
    responsibility: "Map approved motor targets to one effort budget per joint and tick.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/joint-motor-kit/index.js", exportName: "createJointMotorKit",
    publicSubpath: "./domains/physics/articulation/joint-motor"
  }),
  atomicKit({
    id: "articulated-drive-kit", domainPath, apiName: "physicsArticulatedDrive",
    requires: ["n:physics", "physics:joint-motor"], provides: ["physics:articulated-drive"],
    responsibility: "Translate Simulation pose targets through bounded joint drives with one integration authority.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-articulation.mjs"],
    module: "./src/core-domains/physics/articulation/kits/articulated-drive-kit/index.js", exportName: "createArticulatedDriveKit",
    publicSubpath: "./domains/physics/articulation/articulated-drive"
  }),
]);

export const physicsArticulationSubdomainManifest = domainNode({
  id: "physics-articulation-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Articulation",
  responsibility: "Resolve rig ownership, projected joint controls and inverse dynamics.", owns: ["Resolve rig ownership, projected joint controls and inverse dynamics."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_ARTICULATION_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
