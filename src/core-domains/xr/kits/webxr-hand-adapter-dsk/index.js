import { defineDomainServiceKit } from "../../../manifest-domain-service-kit.js";
import { sampleWebXR, pulse } from "../xr-rig-kit/adapters.js";
export { sampleWebXR, pulse };

export function createWebxrHandAdapterDsk() {
  return defineDomainServiceKit({
    id: "webxr-hand-adapter-dsk", domain: "webxr-hand-adapter-dsk", domainPath: "n:xr:webxr-hand-adapter-dsk",
    parentDomainPath: "n:xr", apiName: "webxrHandAdapterDsk", version: "0.1.0",
    stability: "candidate", services: ["adapter"], provides: ["xr:webxr-hand-adapter-dsk"],
    createApi: () => ({ sampleWebXR, pulse })
  });
}
