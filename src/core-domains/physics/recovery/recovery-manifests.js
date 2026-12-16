import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:recovery";
const proofReferences = ["tests/core-domains/core-physics-qualification-public.mjs"];

export const PHYSICS_RECOVERY_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    id: "contact-recovery-kit", domainPath, apiName: "physicsContactRecovery",
    requires: ["n:physics", "physics:contact-persistence"], provides: ["n:physics:recovery", "physics:contact-recovery"],
    responsibility: "Reconstruct or invalidate manifolds and proxies after restore, detach or relocation.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-recovery.mjs"],
    module: "./src/core-domains/physics/recovery/kits/contact-recovery-kit/index.js", exportName: "createContactRecoveryKit",
    publicSubpath: "./domains/physics/recovery/contact-recovery"
  }),
  atomicKit({
    id: "invalid-state-detection-kit", domainPath, apiName: "physicsInvalidStateDetection",
    requires: ["n:physics", "physics:body-registry"], provides: ["physics:invalid-state-detection"],
    responsibility: "Validate finite state, pose, topology, receipt consistency and convergence before commit.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-recovery.mjs"],
    module: "./src/core-domains/physics/recovery/kits/invalid-state-detection-kit/index.js", exportName: "createInvalidStateDetectionKit",
    publicSubpath: "./domains/physics/recovery/invalid-state-detection"
  }),
  atomicKit({
    id: "kill-boundary-kit", domainPath, apiName: "physicsKillBoundary",
    requires: ["n:physics"], provides: ["physics:kill-boundary"],
    responsibility: "Report configured physical bounds crossings without choosing game rules.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-recovery.mjs"],
    module: "./src/core-domains/physics/recovery/kits/kill-boundary-kit/index.js", exportName: "createKillBoundaryKit",
    publicSubpath: "./domains/physics/recovery/kill-boundary"
  }),
  atomicKit({
    id: "physics-failure-receipt-kit", domainPath, apiName: "physicsFailureReceipt",
    requires: ["n:physics"], provides: ["physics:failure-receipt"],
    responsibility: "Return a bounded structured failure with tick, cause, ownership and restoration status.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-recovery.mjs"],
    module: "./src/core-domains/physics/recovery/kits/physics-failure-receipt-kit/index.js", exportName: "createPhysicsFailureReceiptKit",
    publicSubpath: "./domains/physics/recovery/physics-failure-receipt"
  }),
  atomicKit({
    id: "soft-respawn-contract-kit", domainPath, apiName: "physicsSoftRespawnContract",
    requires: ["n:physics", "physics:body-registry"], provides: ["physics:soft-respawn-contract"],
    responsibility: "Offer a portable recovery request to the existing Simulation recovery service.",
    proofReferences: [...proofReferences, "tests/core-domains/core-physics-recovery.mjs"],
    module: "./src/core-domains/physics/recovery/kits/soft-respawn-contract-kit/index.js", exportName: "createSoftRespawnContractKit",
    publicSubpath: "./domains/physics/recovery/soft-respawn-contract"
  }),
]);

export const physicsRecoverySubdomainManifest = domainNode({
  id: "physics-recovery-domain", domainPath, parentDomainPath: "n:physics", label: "Physics Recovery",
  responsibility: "Isolate invalid frames and apply approved recovery with stable identity.", owns: ["Isolate invalid frames and apply approved recovery with stable identity."],
  forbiddenResponsibilities: ["gameplay policy", "external backend ownership"],
  requires: ["n:physics"], provides: PHYSICS_RECOVERY_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
