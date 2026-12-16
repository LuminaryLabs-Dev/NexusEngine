import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { worldSupport, sampleWorld, selectSupport } from "../../environment.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "world-surface-sync-kit");

export function createWorldSurfaceSyncKit(config = {}) {
  return createPureOperationKit(manifest, { worldSupport, sampleSupport:sampleWorld, selectSupport }, config);
}
