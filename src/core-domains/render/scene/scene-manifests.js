import { domainNode, atomicKit } from "../../manifest-input.js";

const domainPath = "n:render:scene";
const requires = ["n:render", "n:render:batch","render:mesh-resource","render:light-binding"];
const proofReferences = ["tests/core-domains/core-surface-frame-scene.mjs"];

export const RENDER_SCENE_KIT_MANIFESTS = Object.freeze([
  atomicKit({
    stateless: true, id: "scene-render-state-kit", domainPath, apiName: "renderSceneRenderState",
    responsibility: "Apply a validated scene delta.",
    provides: ["n:render:scene", "render:scene-render-state"], proofReferences,
    module: "./src/core-domains/render/scene/kits/scene-render-state-kit/index.js",
    exportName: "createSceneRenderStateKit", publicSubpath: "./domains/render/scene/scene-render-state"
  }),
  atomicKit({
    stateless: true, id: "scene-instance-kit", domainPath, apiName: "renderSceneInstance",
    responsibility: "Validate one drawable instance.",
    provides: ["render:scene-instance"], proofReferences,
    module: "./src/core-domains/render/scene/kits/scene-instance-kit/index.js",
    exportName: "createSceneInstanceKit", publicSubpath: "./domains/render/scene/scene-instance"
  }),
  atomicKit({
    stateless: true, id: "scene-layer-kit", domainPath, apiName: "renderSceneLayer",
    responsibility: "Select a layer by name.",
    provides: ["render:scene-layer"], proofReferences,
    module: "./src/core-domains/render/scene/kits/scene-layer-kit/index.js",
    exportName: "createSceneLayerKit", publicSubpath: "./domains/render/scene/scene-layer"
  }),
  atomicKit({
    stateless: true, id: "scene-sort-kit", domainPath, apiName: "renderSceneSort",
    responsibility: "Order opaque and transparent scene content.",
    provides: ["render:scene-sort"], proofReferences,
    module: "./src/core-domains/render/scene/kits/scene-sort-kit/index.js",
    exportName: "createSceneSortKit", publicSubpath: "./domains/render/scene/scene-sort"
  }),
  atomicKit({
    stateless: true, id: "scene-batch-kit", domainPath, apiName: "renderSceneBatch",
    responsibility: "Build ordered draw groups.",
    provides: ["render:scene-batch"], proofReferences,
    module: "./src/core-domains/render/scene/kits/scene-batch-kit/index.js",
    exportName: "createSceneBatchKit", publicSubpath: "./domains/render/scene/scene-batch"
  }),
  atomicKit({
    stateless: true, id: "instance-batch-kit", domainPath, apiName: "renderInstanceBatch",
    responsibility: "Flush a compatible group through the batch service.",
    provides: ["render:instance-batch"], proofReferences,
    module: "./src/core-domains/render/scene/kits/instance-batch-kit/index.js",
    exportName: "createInstanceBatchKit", publicSubpath: "./domains/render/scene/instance-batch"
  }),
  atomicKit({
    stateless: true, id: "static-batch-kit", domainPath, apiName: "renderStaticBatch",
    responsibility: "Select static instances.",
    provides: ["render:static-batch"], proofReferences,
    module: "./src/core-domains/render/scene/kits/static-batch-kit/index.js",
    exportName: "createStaticBatchKit", publicSubpath: "./domains/render/scene/static-batch"
  }),
  atomicKit({
    stateless: true, id: "dynamic-batch-kit", domainPath, apiName: "renderDynamicBatch",
    responsibility: "Select moving instances.",
    provides: ["render:dynamic-batch"], proofReferences,
    module: "./src/core-domains/render/scene/kits/dynamic-batch-kit/index.js",
    exportName: "createDynamicBatchKit", publicSubpath: "./domains/render/scene/dynamic-batch"
  }),
  atomicKit({
    stateless: true, id: "transparent-sort-kit", domainPath, apiName: "renderTransparentSort",
    responsibility: "Order translucent instances back to front.",
    provides: ["render:transparent-sort"], proofReferences,
    module: "./src/core-domains/render/scene/kits/transparent-sort-kit/index.js",
    exportName: "createTransparentSortKit", publicSubpath: "./domains/render/scene/transparent-sort"
  }),
  atomicKit({
    stateless: true, id: "opaque-sort-kit", domainPath, apiName: "renderOpaqueSort",
    responsibility: "Order opaque instances front to back.",
    provides: ["render:opaque-sort"], proofReferences,
    module: "./src/core-domains/render/scene/kits/opaque-sort-kit/index.js",
    exportName: "createOpaqueSortKit", publicSubpath: "./domains/render/scene/opaque-sort"
  }),
  atomicKit({
    stateless: true, id: "render-order-kit", domainPath, apiName: "renderOrder",
    responsibility: "Resolve layer priority and transparency order.",
    provides: ["render:render-order"], proofReferences,
    module: "./src/core-domains/render/scene/kits/render-order-kit/index.js",
    exportName: "createRenderOrderKit", publicSubpath: "./domains/render/scene/render-order"
  }),
]);

export const renderSceneSubdomainManifest = domainNode({
  id: "render-scene-domain", domainPath, parentDomainPath: "n:render",
  label: "Render Scene", responsibility: "Order scene instances and build draw batches.",
  owns: ["Order scene instances and build draw batches"], forbiddenResponsibilities: ["world state or shader compilation"],
  requires, provides: RENDER_SCENE_KIT_MANIFESTS.flatMap(kit => kit.provides), proofReferences
});
