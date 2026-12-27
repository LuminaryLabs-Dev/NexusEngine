import { defineCalculation } from "../../../../pure-operation-kit.js";
import { PHYSICS_CONTACT_KIT_MANIFESTS } from "../../contact-manifests.js";
import { contactEvents } from "../../contacts.js";

const manifest = PHYSICS_CONTACT_KIT_MANIFESTS.find(entry => entry.id === "contact-stay-kit");

export const createContactStayKit = defineCalculation(manifest, { select: contactEvents(false, "stay") });
