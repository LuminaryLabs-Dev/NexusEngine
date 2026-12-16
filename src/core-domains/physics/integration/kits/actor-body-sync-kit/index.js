import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { bindActors, verifyBindings } from "../../entities.js";
import { unbindActor } from "../../attachments.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "actor-body-sync-kit");

export function createActorBodySyncKit(config = {}) {
  return createPureOperationKit(manifest, { bindActors, verifyBindings, unbindActor, bind:bindActors, resolve:verifyBindings, unbind:unbindActor }, config);
}
