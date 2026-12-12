import { createContactPairKit } from "./kits/contact-pair-kit/index.js";
import { createContactPointKit } from "./kits/contact-point-kit/index.js";
import { createContactNormalKit } from "./kits/contact-normal-kit/index.js";
import { createContactManifoldKit } from "./kits/contact-manifold-kit/index.js";
import { createContactPersistenceKit } from "./kits/contact-persistence-kit/index.js";
import { createContactImpulseKit } from "./kits/contact-impulse-kit/index.js";
import { createContactEnterKit } from "./kits/contact-enter-kit/index.js";
import { createContactStayKit } from "./kits/contact-stay-kit/index.js";
import { createContactExitKit } from "./kits/contact-exit-kit/index.js";
import { createSensorEnterKit } from "./kits/sensor-enter-kit/index.js";
import { createSensorStayKit } from "./kits/sensor-stay-kit/index.js";
import { createSensorExitKit } from "./kits/sensor-exit-kit/index.js";

export {
  createContactPairKit,
  createContactPointKit,
  createContactNormalKit,
  createContactManifoldKit,
  createContactPersistenceKit,
  createContactImpulseKit,
  createContactEnterKit,
  createContactStayKit,
  createContactExitKit,
  createSensorEnterKit,
  createSensorStayKit,
  createSensorExitKit
};
export { PHYSICS_CONTACT_KIT_MANIFESTS, physicsContactSubdomainManifest } from "./contact-manifests.js";

export function createPhysicsContactDomain(config = {}) {
  return [
    createContactPairKit(config.contactPair),
    createContactPointKit(config.contactPoint),
    createContactNormalKit(config.contactNormal),
    createContactManifoldKit(config.contactManifold),
    createContactPersistenceKit(config.contactPersistence),
    createContactImpulseKit(config.contactImpulse),
    createContactEnterKit(config.contactEnter),
    createContactStayKit(config.contactStay),
    createContactExitKit(config.contactExit),
    createSensorEnterKit(config.sensorEnter),
    createSensorStayKit(config.sensorStay),
    createSensorExitKit(config.sensorExit)
  ];
}
