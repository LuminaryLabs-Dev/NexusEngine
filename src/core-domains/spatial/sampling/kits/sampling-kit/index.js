import { createDomainKit } from "../../../../domain-kit.js";
import { spatial } from "../../../expression.js";

export const sampling = spatial.sampling;
export function createSpatialSamplingKit(config = {}) {
  return createDomainKit({
    ...config, manifestId: "spatial-sampling-kit", id: config.id ?? "spatial-sampling-kit",
    domain: "spatial-sampling", domainPath: "n:spatial:sampling", parentDomainPath: "n:spatial",
    apiName: config.apiName ?? "spatialSampling", requires: ["n:spatial"], provides: ["n:spatial:sampling"],
    purpose: "Bounded point, grid, volume and stream sampling.", createApi: () => sampling
  });
}
