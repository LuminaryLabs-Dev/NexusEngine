import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { vertexLayout } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "vertex-layout-kit");

export function createVertexLayoutKit(config = {}) {
  return createPureOperationKit(manifest, { normalize: vertexLayout }, config);
}
