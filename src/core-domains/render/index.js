export * from "./visibility/index.js";
export * from "./effects/index.js";
export * from "./animation/index.js";
export * from "./scene/index.js";
export * from "./frame/index.js";
export * from "./pipeline/operations.js";
export * from "./lighting/index.js";
export * from "./geometry/index.js";
export { renderDomainManifest } from "./domain.manifest.js";
export * from "./contracts/index.js";
export * from "./lifecycle/index.js";
export * from "./device/index.js";
export * from "./surface/index.js";
export * from "./resource/index.js";
export * from "./buffer/index.js";
export * from "./texture/index.js";
export * from "./shader/index.js";


import { createRenderDomainContractKit } from "./contracts/kits/render-domain-contract-kit/index.js";

export function createRenderDomain(config = {}) {
  return [createRenderDomainContractKit(config)];
}

export default createRenderDomain;
export * from "./bridge/index.js";
export * from "./capture/index.js";
export * from "./diagnostics/index.js";
export * from "./postprocess/index.js";
export * from "./provider/index.js";
export * from "./xr/index.js";
