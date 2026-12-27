import { createRaycastKit } from "./kits/raycast-kit/index.js";
import { createMultiRaycastKit } from "./kits/multi-raycast-kit/index.js";
import { createShapecastKit } from "./kits/shapecast-kit/index.js";
import { createSweepQueryKit } from "./kits/sweep-query-kit/index.js";
import { createOverlapQueryKit } from "./kits/overlap-query-kit/index.js";
import { createPointQueryKit } from "./kits/point-query-kit/index.js";
import { createClosestPointQueryKit } from "./kits/closest-point-query-kit/index.js";
import { createDistanceQueryKit } from "./kits/distance-query-kit/index.js";
import { createVisibilityQueryKit } from "./kits/visibility-query-kit/index.js";
import { createGroundQueryKit } from "./kits/ground-query-kit/index.js";
import { createQueryFilterKit } from "./kits/query-filter-kit/index.js";

export {
  createRaycastKit,
  createMultiRaycastKit,
  createShapecastKit,
  createSweepQueryKit,
  createOverlapQueryKit,
  createPointQueryKit,
  createClosestPointQueryKit,
  createDistanceQueryKit,
  createVisibilityQueryKit,
  createGroundQueryKit,
  createQueryFilterKit
};
export { PHYSICS_QUERIES_KIT_MANIFESTS, physicsQueriesSubdomainManifest } from "./queries-manifests.js";

export function createPhysicsQueriesDomain(config = {}) {
  return [
    createRaycastKit(config.raycast),
    createMultiRaycastKit(config.multiRaycast),
    createShapecastKit(config.shapecast),
    createSweepQueryKit(config.sweepQuery),
    createOverlapQueryKit(config.overlapQuery),
    createPointQueryKit(config.pointQuery),
    createClosestPointQueryKit(config.closestPointQuery),
    createDistanceQueryKit(config.distanceQuery),
    createVisibilityQueryKit(config.visibilityQuery),
    createGroundQueryKit(config.groundQuery),
    createQueryFilterKit(config.queryFilter)
  ];
}

// Stateless queries for read-only consumers such as camera and movement probes.
export { groundQuery, multiRaycast, sweepQuery, sweepMovingQuery, visibilityQuery } from "./queries.js";
