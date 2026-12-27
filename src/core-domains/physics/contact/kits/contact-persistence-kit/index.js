import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactEvents, contactPersistence } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-persistence-kit");

function select(transitions, sensor, phase) {
    if (!["enter", "stay", "exit"].includes(phase)) throw TypeError("Unknown contact phase");
    return contactEvents(sensor, phase)(transitions);
  }

export const createContactPersistenceKit = defineCalculation(manifest, { diff: contactPersistence, select }, [
    { id: "physics.transitions", method: "diff", inputs: { before: "array", current: "array" }, output: "events", type: "array" },
    { id: "physics.contacts", method: "select", inputs: { transitions: "array", sensor: "boolean", phase: "string" }, output: "contacts", type: "array" },
  ]);
