import { defineCoreDomainManifest } from "../domain-manifest.js";
import { atomicKit, domainNode, manifestShell } from "../manifest-input.js";
import { RESTORED_SIMULATION_ADAPTER_KITS, RESTORED_SIMULATION_KITS, RESTORED_SIMULATION_SUBDOMAINS } from "./restored-behavior-manifests.js";

import particlesDomain from "./particles/subdomain.manifest.js";
import particleKit from "./particles/kits/particle-system-kit/kit.manifest.js";

const simulationProof = ["tests/core-kits/core-simulation-kit-smoke.mjs", "tests/core-kits/core-simulation-resolution-smoke.mjs"];
const physicsProof = ["tests/core-domains/core-physics-domain-smoke.mjs", "tests/core-kits/core-physics-provider-smoke.mjs"];
const motionProof = ["tests/core-domains/core-motion-domain-smoke.mjs", "tests/core-kits/core-motion-kit-smoke.mjs"];

export const simulationDomainManifest = defineCoreDomainManifest(manifestShell({
  root: domainNode({ id: "simulation-domain", domainPath: "n:simulation", label: "Simulation", responsibility: "Own deterministic simulation objectives, resources, hazards, pressure, checkpoints, timers, and resolution contracts.", owns: ["simulation state", "objectives", "resources", "hazards", "timers", "resolution receipts"], forbiddenResponsibilities: ["game balance presets", "rendering", "input", "physical backend"], requires: ["n:runtime:realtime"], provides: ["n:simulation", "simulation:state", "simulation:resolution"], proofReferences: simulationProof }),
  subdomains: [
    domainNode({ id: "simulation-physics-domain", domainPath: "n:simulation:physics", parentDomainPath: "n:simulation", label: "Simulation Physics", responsibility: "Adapt legacy simulation descriptors and queries to validated Physics providers.", owns: ["legacy descriptor conversion", "simulation query adapters", "provider dispatch"], forbiddenResponsibilities: ["physics backend implementation", "renderer transforms", "game damage"], requires: ["n:simulation"], provides: ["n:simulation:physics", "physics:descriptor", "physics:query"], proofReferences: physicsProof }),
    domainNode({ id: "simulation-physics-articulated-domain", domainPath: "n:simulation:physics:articulated", parentDomainPath: "n:simulation:physics", label: "Simulation Articulated Physics", responsibility: "Own articulated body topology, joint dynamics inputs, and backend-neutral articulation state.", owns: ["articulated topology", "joint dynamics", "articulation state"], forbiddenResponsibilities: ["rig animation", "physics backend", "character policy"], requires: ["n:simulation:physics"], provides: ["n:simulation:physics:articulated", "physics:articulated-dynamics"], proofReferences: physicsProof }),
    domainNode({ id: "simulation-motion-domain", domainPath: "n:simulation:motion", parentDomainPath: "n:simulation", label: "Simulation Motion", responsibility: "Own intent-to-motion descriptors, movement modes, trajectories, velocity state, movement policies, and deterministic pose solving.", owns: ["motion intent", "movement modes", "trajectories", "velocity state", "pose solving"], forbiddenResponsibilities: ["input bindings", "animation playback", "physics backend", "rendered animation"], requires: ["n:simulation"], provides: ["n:simulation:motion", "motion:intent", "motion:trajectory", "motion:velocity", "motion:inverse-kinematics"], proofReferences: motionProof }),
    domainNode({ id: "simulation-motion-articulated-domain", domainPath: "n:simulation:motion:articulated", parentDomainPath: "n:simulation:motion", label: "Simulation Articulated Motion", responsibility: "Own target poses, joint limits, articulation motion plans, and drive requests.", owns: ["joint targets", "joint limits", "articulation plans", "drive requests"], forbiddenResponsibilities: ["physics solving", "animation rendering", "rig assets"], requires: ["n:simulation:motion"], provides: ["n:simulation:motion:articulated", "motion:articulated-plan"], proofReferences: motionProof }),
    particlesDomain,
    ...RESTORED_SIMULATION_SUBDOMAINS
  ],
  publicEntry: { subpath: "./domains/simulation", module: "./src/core-domains/simulation/index.js" },
  publicKits: [
    atomicKit({ id: "simulation-state-kit", responsibility: "Manage deterministic simulation objectives, resources, hazards, timers, and resolution receipts.", domainPath: "n:simulation", apiName: "simulation", requires: ["n:runtime:realtime"], provides: ["n:simulation", "simulation:state", "simulation:resolution"], module: "./src/core-domains/simulation/kits/simulation-kit/index.js", exportName: "createSimulationKit", publicSubpath: "./domains/simulation/runtime", proofReferences: simulationProof }),
    atomicKit({ id: "simulation-physics-contract-kit", responsibility: "Adapt simulation descriptors and queries to the canonical Physics provider contract.", domainPath: "n:simulation:physics", apiName: "physicsContract", requires: ["n:simulation"], provides: ["n:simulation:physics", "physics:descriptor", "physics:query"], module: "./src/core-domains/simulation/physics/kits/physics-kit/catalog-factory.js", exportName: "createSimulationPhysicsContractKit", publicSubpath: "./domains/simulation/physics", proofReferences: physicsProof }),
    atomicKit({ id: "articulated-physics-kit", responsibility: "Manage backend-neutral articulated body topology and joint dynamics state.", domainPath: "n:simulation:physics:articulated", apiName: "articulatedPhysics", requires: ["n:simulation:physics"], provides: ["n:simulation:physics:articulated", "physics:articulated-dynamics"], module: "./src/core-domains/simulation/physics/articulated-dynamics-domain/index.js", exportName: "createArticulatedDynamicsDomain", publicSubpath: "./domains/simulation/physics/articulated", proofReferences: physicsProof }),
    atomicKit({ id: "motion-contract-kit", responsibility: "Manage intent-to-motion descriptors, trajectories, velocity state, and movement policies.", domainPath: "n:simulation:motion", apiName: "motion", requires: ["n:simulation"], provides: ["n:simulation:motion", "motion:intent", "motion:trajectory", "motion:velocity"], module: "./src/core-domains/simulation/motion/kits/motion-kit/index.js", exportName: "createMotionKit", publicSubpath: "./domains/simulation/motion", proofReferences: motionProof }),
    atomicKit({ id: "two-bone-ik-kit", responsibility: "Solve deterministic two-bone inverse-kinematics poses.", domainPath: "n:simulation:motion", apiName: "twoBoneIk", provides: ["motion:inverse-kinematics"], module: "./src/core-domains/simulation/motion/kits/two-bone-ik-kit/index.js", exportName: "createTwoBoneIKKit", publicSubpath: "./domains/simulation/motion/two-bone-ik", proofReferences: ["tests/core-kits/core-utility-articulation-smoke.mjs"] }),
    atomicKit({ id: "articulated-motion-kit", responsibility: "Create target poses, joint limits, articulation plans, and drive requests.", domainPath: "n:simulation:motion:articulated", apiName: "articulatedMotion", requires: ["n:simulation:motion"], provides: ["n:simulation:motion:articulated", "motion:articulated-plan"], module: "./src/core-domains/simulation/motion/articulated-motion-domain/index.js", exportName: "createArticulatedMotionDomain", publicSubpath: "./domains/simulation/motion/articulated", proofReferences: motionProof }),
    atomicKit({ id: "articulated-motion-drive-adapter-kit", kind: "adapter-kit", responsibility: "Translate articulated motion plans into backend-neutral physics drive requests.", domainPath: "n:simulation:physics:articulated", apiName: "articulatedMotionDrive", requires: ["motion:articulated-plan", "physics:articulated-dynamics"], provides: ["simulation:articulated-drive-adapter"], module: "./src/core-domains/simulation/physics/adapters/articulated-motion-drive-adapter/index.js", exportName: "createArticulatedMotionDriveAdapter", publicSubpath: "./domains/simulation/adapters/articulated-drive", proofReferences: physicsProof }),
    particleKit,
    ...RESTORED_SIMULATION_KITS,
    ...RESTORED_SIMULATION_ADAPTER_KITS
  ],
  adapters: [
    { id: "articulated-motion-drive-adapter", domainPath: "n:simulation:physics:articulated", responsibility: "Translate Motion articulation plans into Physics drive requests.", source: { module: "./src/core-domains/simulation/physics/adapters/articulated-motion-drive-adapter/index.js" }, environments: ["browser", "node", "worker"], proofReferences: physicsProof },
    ...RESTORED_SIMULATION_ADAPTER_KITS.map((kit) => ({ id: kit.id, domainPath: kit.domainPath, responsibility: kit.responsibility, source: { module: kit.source.module }, environments: kit.environments, proofReferences: kit.proof.references }))
  ]
}), {
  "action-locomotion-kit": { methods: { getFrame: [], getIntent: [], step: ["command?"] } },
  "articulated-motion-drive-adapter-kit": { methods: { blendPhysicalPose: ["input?"], drive: ["input?"], poseToMotorRequests: ["input?"] } },
  "articulated-motion-kit": { methods: { evaluatePose: ["input?"], getDiagnostics: [], getFrame: [], getPose: ["id"], getRig: ["id"], solve: ["input?"] } },
  "articulated-physics-kit": { methods: { getArticulation: ["id"], getDiagnostics: [], getFrame: [] } },
  "cargo-manifest-kit": { methods: { advance: ["command?"], availableItems: [], deposit: ["command?"], nearestAvailable: ["point", "radius"], pickUp: ["command?"] } },
  "economy-account-kit": { methods: { canAfford: ["account?", "amount?"], listLedger: [], transact: ["command?"] } },
  "facility-economy-adapter-kit": { methods: { apply: ["command?"] } },
  "facility-operations-kit": { methods: { add: ["command?"], advance: ["command?"], setStatus: ["command?"] } },
  "hazard-field-kit": { methods: { advance: ["command?"], checkCircle: ["circle"], setBounds: ["command?"] } },
  "lifecycle-economy-adapter-kit": { methods: { apply: ["command?"] } },
  "lifecycle-facility-adapter-kit": { methods: { apply: ["command?"] } },
  "lifecycle-progression-kit": { methods: {
    add: ["command?"], advance: ["command?"], start: ["command?"],
    objectivesMet: { record: { required: "array", completed: "array" }, returns: "boolean" }
  } },
  "locomotion-contact-response-adapter-kit": { methods: { correct: ["input?"] } },
  "motion-contract-kit": { methods: {
    clearIntent: ["id"],
    commitMotionFrame: ["input?"],
    createRootMotionRequest: ["input?"],
    getIntent: ["id"],
    getMotionFrame: [],
    getMotionHistory: [],
    getMovementMode: ["id"],
    getTrajectory: ["id"],
    listMovementModes: [],
    submitIntent: ["input?"],
    submitTrajectory: ["input?"],
    validateFrame: ["value"],
    validateIntent: ["value"],
  } },
  "occupant-flow-kit": { methods: { advance: ["command?"], serve: ["command?"], spawn: ["command?"] } },
  "particle-system-kit": { activation: ["particles"], methods: { hasWork: [] } },
  "pursuit-pressure-kit": { methods: { adjust: ["command?"], advance: ["command?"], recover: ["command?"], setDistance: ["command?"] } },
  "simulation-state-kit": { methods: {
    markCheckpoints: { record: { players: "object", marks: "array" }, returns: "object" },
    withinReach: { record: { actions: "array", target: "vector3", radius: "number" }, returns: "boolean" },
    resolveRound: { record: { state: "object", phase: "string", running: "boolean", won: "boolean", expired: "boolean" }, returns: "object" }
  } },
  "simulation-physics-contract-kit": { methods: { getFrame: [] } },
  "soft-respawn-kit": { methods: { getSubject: ["subjectId"], recover: ["command?"] } },
  "transport-route-kit": { methods: { advance: ["command?"], call: ["command?"] } },
  "two-bone-ik-kit": { methods: { clampTargetToReach: ["root", "target", "maxLength", "minLength?"], projectPoleDirection: ["forward", "pole?"], solveTwoBoneIK: ["input"] } },
  "vehicle-dynamics-kit": { methods: { getFrame: [], setBounds: ["command?"], step: ["command?"] } },
  "vehicle-water-response-adapter-kit": { methods: { respond: ["input?"] } },
  "world-contact-kit": { methods: { getContact: [], getCorrection: [], resolve: ["command?"] } },
});

export default simulationDomainManifest;
