import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { validateGeometry } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "geometry-validation-kit");

export function createGeometryValidationKit(config = {}) {
  return createPureOperationKit(manifest, { inspect: validateGeometry }, config);
}
