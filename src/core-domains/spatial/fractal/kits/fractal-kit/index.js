import { createDomainKit } from "../../../../domain-kit.js";
import { spatial } from "../../../expression.js";

export const fractal = spatial.fractal;
export function createSpatialFractalKit(config = {}) {
  return createDomainKit({
    ...config, manifestId: "spatial-fractal-kit", id: config.id ?? "spatial-fractal-kit",
    domain: "spatial-fractal", domainPath: "n:spatial:fractal", parentDomainPath: "n:spatial",
    apiName: config.apiName ?? "spatialFractal", requires: ["n:spatial"], provides: ["n:spatial:fractal"],
    purpose: "Weighted multiscale scalar compositions.", createApi: () => fractal
  });
}
