import { defineDomainServiceKit } from "../../../manifest-domain-service-kit.js";
import { sampleDesktop, sampleGamepad, sampleTouch, createSimulatedXR } from "../xr-rig-kit/adapters.js";
export { sampleDesktop, sampleGamepad, sampleTouch, createSimulatedXR };

export function createHandInputAdapterKit() {
  return defineDomainServiceKit({
    id: "hand-input-adapter-kit", domain: "hand-input-adapter", domainPath: "n:xr:hand-input-adapter",
    parentDomainPath: "n:xr", apiName: "handInputAdapter", version: "0.1.0",
    stability: "candidate", services: ["adapter"], provides: ["xr:hand-input-adapter"],
    createApi: () => ({ sampleDesktop, sampleGamepad, sampleTouch, createSimulatedXR })
  });
}
