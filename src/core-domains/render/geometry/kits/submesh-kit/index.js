import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { submesh } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "submesh-kit");

export function createSubmeshKit(config = {}) {
  return createPureOperationKit(manifest, { normalize: submesh }, config);
}
