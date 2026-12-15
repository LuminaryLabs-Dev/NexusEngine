import { createDomainKit } from "../../../../domain-kit.js";
import { spatial } from "../../../expression.js";

export const distance = spatial.distance;
export function createSpatialDistanceKit(config = {}) {
  return createDomainKit({
    ...config, manifestId: "spatial-distance-kit", id: config.id ?? "spatial-distance-kit",
    domain: "spatial-distance", domainPath: "n:spatial:distance", parentDomainPath: "n:spatial",
    apiName: config.apiName ?? "spatialDistance", requires: ["n:spatial"], provides: ["n:spatial:distance"],
    purpose: "Classified distance primitives and constructive operations.", createApi: () => distance
  });
}
