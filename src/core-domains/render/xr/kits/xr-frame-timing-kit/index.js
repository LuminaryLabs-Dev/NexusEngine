import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_XR_KIT_MANIFESTS } from "../../xr-manifests.js";
import { xrFrameTiming } from "../../operations.js";

const manifest = RENDER_XR_KIT_MANIFESTS.find(entry => entry.id === "xr-frame-timing-kit");
export function createXrFrameTimingKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: xrFrameTiming }, config);
}
