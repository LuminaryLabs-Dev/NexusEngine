import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { instanceGeometry } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "instance-geometry-kit");

export function createInstanceGeometryKit(config = {}) {
  return createPureOperationKit(manifest, { normalize: instanceGeometry }, config);
}
