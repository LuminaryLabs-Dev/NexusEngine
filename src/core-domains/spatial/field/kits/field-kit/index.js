import { createDomainKit } from "../../../../domain-kit.js";
import { spatial } from "../../../expression.js";

export const field = spatial.field;
export function createSpatialFieldKit(config = {}) {
  return createDomainKit({
    ...config, manifestId: "spatial-field-kit", id: config.id ?? "spatial-field-kit",
    domain: "spatial-field", domainPath: "n:spatial:field", parentDomainPath: "n:spatial",
    apiName: config.apiName ?? "spatialField", requires: ["n:spatial"], provides: ["n:spatial:field"],
    purpose: "Scalar and vector fields and differential operators.", createApi: () => field
  });
}
