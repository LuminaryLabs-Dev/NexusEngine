import { createMeshResourceKit } from "./kits/mesh-resource-kit/index.js";
import { createVertexLayoutKit } from "./kits/vertex-layout-kit/index.js";
import { createIndexLayoutKit } from "./kits/index-layout-kit/index.js";
import { createSubmeshKit } from "./kits/submesh-kit/index.js";
import { createMorphTargetKit } from "./kits/morph-target-kit/index.js";
import { createSkinningBufferKit } from "./kits/skinning-buffer-kit/index.js";
import { createInstanceGeometryKit } from "./kits/instance-geometry-kit/index.js";
import { createTerrainGeometryKit } from "./kits/terrain-geometry-kit/index.js";
import { createGeometryValidationKit } from "./kits/geometry-validation-kit/index.js";

export {
  createMeshResourceKit,
  createVertexLayoutKit,
  createIndexLayoutKit,
  createSubmeshKit,
  createMorphTargetKit,
  createSkinningBufferKit,
  createInstanceGeometryKit,
  createTerrainGeometryKit,
  createGeometryValidationKit
};
export { RENDER_GEOMETRY_KIT_MANIFESTS, renderGeometrySubdomainManifest } from "./geometry-manifests.js";

export function createRenderGeometryDomain(config = {}) {
  return [
    createMeshResourceKit(config.meshResource),
    createVertexLayoutKit(config.vertexLayout),
    createIndexLayoutKit(config.indexLayout),
    createSubmeshKit(config.submesh),
    createMorphTargetKit(config.morphTarget),
    createSkinningBufferKit(config.skinningBuffer),
    createInstanceGeometryKit(config.instanceGeometry),
    createTerrainGeometryKit(config.terrainGeometry),
    createGeometryValidationKit(config.geometryValidation)
  ];
}
