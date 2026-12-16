import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { resolveIntents } from "../../entities.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "motion-intent-sync-kit");

export function createMotionIntentSyncKit(config = {}) {
  return createPureOperationKit(manifest, { resolveIntents, planFrame:resolveIntents, projectIntent:(bindings,intent)=>resolveIntents(bindings,[intent]) }, config);
}
