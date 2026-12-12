import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { indexLayout } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "index-layout-kit");

export function createIndexLayoutKit(config = {}) {
  return createPureOperationKit(manifest, { normalize: indexLayout }, config);
}
