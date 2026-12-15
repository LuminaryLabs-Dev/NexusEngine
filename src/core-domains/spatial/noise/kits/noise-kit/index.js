import { createDomainKit } from "../../../../domain-kit.js";
import { spatial } from "../../../expression.js";

export const noise = spatial.noise;
export function createSpatialNoiseKit(config = {}) {
  return createDomainKit({
    ...config, manifestId: "spatial-noise-kit", id: config.id ?? "spatial-noise-kit",
    domain: "spatial-noise", domainPath: "n:spatial:noise", parentDomainPath: "n:spatial",
    apiName: config.apiName ?? "spatialNoise", requires: ["n:spatial"], provides: ["n:spatial:noise"],
    purpose: "Seeded lattice, simplex and cellular noise.", createApi: () => noise
  });
}
