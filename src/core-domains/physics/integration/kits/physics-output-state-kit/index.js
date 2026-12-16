import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { frameKey, joinFrame } from "../../integration-contracts.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "physics-output-state-kit");

export function createPhysicsOutputStateKit(config = {}) {
  return createPureOperationKit(manifest, { frameKey, joinFrame, commit:joinFrame, read:(pipeline,epoch)=>pipeline.latest(epoch), getCursor:pipeline=>pipeline.latest()?.receipt??null }, config);
}
