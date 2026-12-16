import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { planObject } from "../../entities.js";
import { attachObject, detachObject } from "../../attachments.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "object-shape-sync-kit");

export function createObjectShapeSyncKit(config = {}) {
  return createPureOperationKit(manifest, { planObject, attachObject, detachObject, planChanges:planObject, validateReferences:planObject }, config);
}
