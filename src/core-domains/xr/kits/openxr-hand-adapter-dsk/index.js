import { defineDomainServiceKit } from "../../../manifest-domain-service-kit.js";
import { sampleOpenXR } from "../xr-rig-kit/adapters.js";
export { sampleOpenXR };

export function createOpenxrHandAdapterDsk() {
  return defineDomainServiceKit({
    id: "openxr-hand-adapter-dsk", domain: "openxr-hand-adapter-dsk", domainPath: "n:xr:openxr-hand-adapter-dsk",
    parentDomainPath: "n:xr", apiName: "openxrHandAdapterDsk", version: "0.1.0",
    stability: "candidate", services: ["adapter"], provides: ["xr:openxr-hand-adapter-dsk"],
    createApi: () => ({ sampleOpenXR })
  });
}
