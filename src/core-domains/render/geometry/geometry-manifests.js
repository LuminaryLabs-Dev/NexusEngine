import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:geometry";
const requires = ["n:render", "render:buffer-layout"];
const proofReferences = ["tests/core-domains/core-physics-render-contact-geometry.mjs"];

export const RENDER_GEOMETRY_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "mesh-resource-kit", domainPath, apiName: "renderMeshResource",
    responsibility: "Build an indexed triangle resource with validated ranges.",
    provides: ["n:render:geometry", "render:mesh-resource"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/mesh-resource-kit/index.js",
    exportName: "createMeshResourceKit", publicSubpath: "./domains/render/geometry/mesh-resource"
  }),
  atomicKit({
    stateless: true, id: "vertex-layout-kit", domainPath, apiName: "renderVertexLayout",
    responsibility: "Validate vertex semantics against logical buffer layouts.",
    provides: ["render:vertex-layout"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/vertex-layout-kit/index.js",
    exportName: "createVertexLayoutKit", publicSubpath: "./domains/render/geometry/vertex-layout"
  }),
  atomicKit({
    stateless: true, id: "index-layout-kit", domainPath, apiName: "renderIndexLayout",
    responsibility: "Choose an index format and verify vertex bounds.",
    provides: ["render:index-layout"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/index-layout-kit/index.js",
    exportName: "createIndexLayoutKit", publicSubpath: "./domains/render/geometry/index-layout"
  }),
  atomicKit({
    stateless: true, id: "submesh-kit", domainPath, apiName: "renderSubmesh",
    responsibility: "Validate material partitions on triangle boundaries.",
    provides: ["render:submesh"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/submesh-kit/index.js",
    exportName: "createSubmeshKit", publicSubpath: "./domains/render/geometry/submesh"
  }),
  atomicKit({
    stateless: true, id: "morph-target-kit", domainPath, apiName: "renderMorphTarget",
    responsibility: "Apply weighted vertex offsets.",
    provides: ["render:morph-target"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/morph-target-kit/index.js",
    exportName: "createMorphTargetKit", publicSubpath: "./domains/render/geometry/morph-target"
  }),
  atomicKit({
    stateless: true, id: "skinning-buffer-kit", domainPath, apiName: "renderSkinningBuffer",
    responsibility: "Validate joint references and normalize skin influences.",
    provides: ["render:skinning-buffer"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/skinning-buffer-kit/index.js",
    exportName: "createSkinningBufferKit", publicSubpath: "./domains/render/geometry/skinning-buffer"
  }),
  atomicKit({
    stateless: true, id: "instance-geometry-kit", domainPath, apiName: "renderInstanceGeometry",
    responsibility: "Prepare finite per-instance transform matrices.",
    provides: ["render:instance-geometry"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/instance-geometry-kit/index.js",
    exportName: "createInstanceGeometryKit", publicSubpath: "./domains/render/geometry/instance-geometry"
  }),
  atomicKit({
    stateless: true, id: "terrain-geometry-kit", domainPath, apiName: "renderTerrainGeometry",
    responsibility: "Triangulate a regular height grid with upward winding.",
    provides: ["render:terrain-geometry"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/terrain-geometry-kit/index.js",
    exportName: "createTerrainGeometryKit", publicSubpath: "./domains/render/geometry/terrain-geometry"
  }),
  atomicKit({
    stateless: true, id: "geometry-validation-kit", domainPath, apiName: "renderGeometryValidation",
    responsibility: "Report portable bounds and triangle counts or diagnostic failure.",
    provides: ["render:geometry-validation"], proofReferences,
    module: "./src/core-domains/render/geometry/kits/geometry-validation-kit/index.js",
    exportName: "createGeometryValidationKit", publicSubpath: "./domains/render/geometry/geometry-validation"
  }),
]);

export const renderGeometrySubdomainManifest = domainNode({
  id: "render-geometry-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Geometry", responsibility: "Indexed triangle data, layout validation and deformation inputs.",
  owns: ["Indexed triangle data, layout validation and deformation inputs"], forbiddenResponsibilities: ["GPU allocation and draw submission"],
  requires, provides: RENDER_GEOMETRY_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
