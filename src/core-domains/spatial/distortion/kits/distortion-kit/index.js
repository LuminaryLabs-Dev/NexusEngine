import { createDomainKit } from "../../../../domain-kit.js";
import { spatial } from "../../../expression.js";

export const distortion = spatial.distortion;
export function createSpatialDistortionKit(config = {}) {
  return createDomainKit({
    ...config, manifestId: "spatial-distortion-kit", id: config.id ?? "spatial-distortion-kit",
    domain: "spatial-distortion", domainPath: "n:spatial:distortion", parentDomainPath: "n:spatial",
    apiName: config.apiName ?? "spatialDistortion", requires: ["n:spatial"], provides: ["n:spatial:distortion"],
    purpose: "Coordinate mappings and domain deformation.", createApi: () => distortion
  });
}
