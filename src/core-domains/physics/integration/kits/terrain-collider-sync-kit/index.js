import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { PHYSICS_INTEGRATION_KIT_MANIFESTS } from "../../integration-manifests.js";
import { planCells, terrainPlan, prepareTerrain, activateTerrain, releaseTerrain } from "../../environment.js";

const manifest = PHYSICS_INTEGRATION_KIT_MANIFESTS.find(entry => entry.id === "terrain-collider-sync-kit");

export function createTerrainColliderSyncKit(config = {}) {
  return createPureOperationKit(manifest, { terrainPlan, prepareTerrain, activateTerrain, releaseTerrain, planCells, prepareCell:terrainPlan, sampleSupport:prepareTerrain, releaseCell:releaseTerrain }, config);
}
