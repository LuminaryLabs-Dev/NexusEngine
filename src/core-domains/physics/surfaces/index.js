export { prepareHeightfield } from "./surfaces.js";
import { createGroundContactKit } from "./kits/ground-contact-kit/index.js";
import { createSlopeContactKit } from "./kits/slope-contact-kit/index.js";
import { createTerrainCollisionKit } from "./kits/terrain-collision-kit/index.js";
import { createHeightfieldCollisionKit } from "./kits/heightfield-collision-kit/index.js";
import { createMeshSurfaceContactKit } from "./kits/mesh-surface-contact-kit/index.js";
import { createWaterContactKit } from "./kits/water-contact-kit/index.js";
import { createBuoyancyQueryKit } from "./kits/buoyancy-query-kit/index.js";
import { createDragResponseKit } from "./kits/drag-response-kit/index.js";
import { createSurfaceClassificationKit } from "./kits/surface-classification-kit/index.js";

export {
  createGroundContactKit,
  createSlopeContactKit,
  createTerrainCollisionKit,
  createHeightfieldCollisionKit,
  createMeshSurfaceContactKit,
  createWaterContactKit,
  createBuoyancyQueryKit,
  createDragResponseKit,
  createSurfaceClassificationKit
};
export { PHYSICS_SURFACES_KIT_MANIFESTS, physicsSurfacesSubdomainManifest } from "./surfaces-manifests.js";

export function createPhysicsSurfacesDomain(config = {}) {
  return [
    createGroundContactKit(config.groundContact),
    createSlopeContactKit(config.slopeContact),
    createTerrainCollisionKit(config.terrainCollision),
    createHeightfieldCollisionKit(config.heightfieldCollision),
    createMeshSurfaceContactKit(config.meshSurfaceContact),
    createWaterContactKit(config.waterContact),
    createBuoyancyQueryKit(config.buoyancyQuery),
    createDragResponseKit(config.dragResponse),
    createSurfaceClassificationKit(config.surfaceClassification)
  ];
}
