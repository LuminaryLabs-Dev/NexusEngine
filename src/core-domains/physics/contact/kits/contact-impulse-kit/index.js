import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactImpulse } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-impulse-kit");

export const createContactImpulseKit = defineCalculation(manifest, { resolve: contactImpulse }, [
    { id: "physics.contactImpulse", method: "resolve", inputs: { normal: "vector3", magnitude: "number" }, output: "impulse", type: "vector3" },
  ]);
