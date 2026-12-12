import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PIPELINE_KIT_MANIFESTS } from "../../pipeline-manifests.js";
import { rasterState } from "../../execution.js";

const manifest = RENDER_PIPELINE_KIT_MANIFESTS.find(entry => entry.id === "raster-state-kit");

export function createRasterStateKit(config = {}) {
  return createPureOperationKit(manifest, { compile: rasterState }, config);
}
