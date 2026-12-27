import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:physics:contact";
const requires = ["n:physics", "physics:collision-detection-result"];
const proofReferences = ["tests/core-domains/core-physics-render-contact-geometry.mjs", "tests/core-domains/core-physics-foundations-integration.mjs"];

export const PHYSICS_CONTACT_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "contact-pair-kit", domainPath, apiName: "physicsContactPair",
    responsibility: "Normalize proxy order and produce an unambiguous contact key.",
    provides: ["n:physics:contact", "physics:contact-pair"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-pair-kit/index.js",
    exportName: "createContactPairKit", publicSubpath: "./domains/physics/contact/contact-pair"
  }),
  atomicKit({
    stateless: true, id: "contact-point-kit", domainPath, apiName: "physicsContactPoint",
    responsibility: "Compute midpoint of paired witnesses.",
    provides: ["physics:contact-point"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-point-kit/index.js",
    exportName: "createContactPointKit", publicSubpath: "./domains/physics/contact/contact-point"
  }),
  atomicKit({
    stateless: true, id: "contact-normal-kit", domainPath, apiName: "physicsContactNormal",
    responsibility: "Normalize finite direction vectors.",
    provides: ["physics:contact-normal"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-normal-kit/index.js",
    exportName: "createContactNormalKit", publicSubpath: "./domains/physics/contact/contact-normal"
  }),
  atomicKit({
    stateless: true, id: "contact-manifold-kit", domainPath, apiName: "physicsContactManifold",
    responsibility: "Combine ordered collision witnesses into a penetration manifold.",
    provides: ["physics:contact-manifold"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-manifold-kit/index.js",
    exportName: "createContactManifoldKit", publicSubpath: "./domains/physics/contact/contact-manifold"
  }),
  atomicKit({
    stateless: true, id: "contact-persistence-kit", domainPath, apiName: "physicsContactPersistence",
    responsibility: "Diff two contact frames without hidden state.",
    provides: ["physics:contact-persistence"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-persistence-kit/index.js",
    exportName: "createContactPersistenceKit", publicSubpath: "./domains/physics/contact/contact-persistence"
  }),
  atomicKit({
    stateless: true, id: "contact-impulse-kit", domainPath, apiName: "physicsContactImpulse",
    responsibility: "Resolve a normal impulse vector from its scalar magnitude.",
    provides: ["physics:contact-impulse"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-impulse-kit/index.js",
    exportName: "createContactImpulseKit", publicSubpath: "./domains/physics/contact/contact-impulse"
  }),
  atomicKit({
    stateless: true, id: "contact-enter-kit", domainPath, apiName: "physicsContactEnter",
    responsibility: "Select enter transitions for contact pairs.",
    provides: ["physics:contact-enter"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-enter-kit/index.js",
    exportName: "createContactEnterKit", publicSubpath: "./domains/physics/contact/contact-enter"
  }),
  atomicKit({
    stateless: true, id: "contact-stay-kit", domainPath, apiName: "physicsContactStay",
    responsibility: "Select stay transitions for contact pairs.",
    provides: ["physics:contact-stay"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-stay-kit/index.js",
    exportName: "createContactStayKit", publicSubpath: "./domains/physics/contact/contact-stay"
  }),
  atomicKit({
    stateless: true, id: "contact-exit-kit", domainPath, apiName: "physicsContactExit",
    responsibility: "Select exit transitions for contact pairs.",
    provides: ["physics:contact-exit"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/contact-exit-kit/index.js",
    exportName: "createContactExitKit", publicSubpath: "./domains/physics/contact/contact-exit"
  }),
  atomicKit({
    stateless: true, id: "sensor-enter-kit", domainPath, apiName: "physicsSensorEnter",
    responsibility: "Select enter transitions for sensor pairs.",
    provides: ["physics:sensor-enter"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/sensor-enter-kit/index.js",
    exportName: "createSensorEnterKit", publicSubpath: "./domains/physics/contact/sensor-enter"
  }),
  atomicKit({
    stateless: true, id: "sensor-stay-kit", domainPath, apiName: "physicsSensorStay",
    responsibility: "Select stay transitions for sensor pairs.",
    provides: ["physics:sensor-stay"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/sensor-stay-kit/index.js",
    exportName: "createSensorStayKit", publicSubpath: "./domains/physics/contact/sensor-stay"
  }),
  atomicKit({
    stateless: true, id: "sensor-exit-kit", domainPath, apiName: "physicsSensorExit",
    responsibility: "Select exit transitions for sensor pairs.",
    provides: ["physics:sensor-exit"], proofReferences,
    module: "./src/core-domains/physics/contact/kits/sensor-exit-kit/index.js",
    exportName: "createSensorExitKit", publicSubpath: "./domains/physics/contact/sensor-exit"
  }),
]);

export const physicsContactSubdomainManifest = domainNode({
  id: "physics-contact-domain", domainPath, parentDomainPath: "n:physics",
  label: "Physics Contact", responsibility: "Contact witnesses, manifold orientation and deterministic contact or sensor transitions.",
  owns: ["Contact witnesses, manifold orientation and deterministic contact or sensor transitions"], forbiddenResponsibilities: ["solver integration and persistent provider state"],
  requires, provides: PHYSICS_CONTACT_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
