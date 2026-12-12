import { createSceneRenderStateKit } from "./kits/scene-render-state-kit/index.js";
import { createSceneInstanceKit } from "./kits/scene-instance-kit/index.js";
import { createSceneLayerKit } from "./kits/scene-layer-kit/index.js";
import { createSceneSortKit } from "./kits/scene-sort-kit/index.js";
import { createSceneBatchKit } from "./kits/scene-batch-kit/index.js";
import { createInstanceBatchKit } from "./kits/instance-batch-kit/index.js";
import { createStaticBatchKit } from "./kits/static-batch-kit/index.js";
import { createDynamicBatchKit } from "./kits/dynamic-batch-kit/index.js";
import { createTransparentSortKit } from "./kits/transparent-sort-kit/index.js";
import { createOpaqueSortKit } from "./kits/opaque-sort-kit/index.js";
import { createRenderOrderKit } from "./kits/render-order-kit/index.js";

export {
  createSceneRenderStateKit,
  createSceneInstanceKit,
  createSceneLayerKit,
  createSceneSortKit,
  createSceneBatchKit,
  createInstanceBatchKit,
  createStaticBatchKit,
  createDynamicBatchKit,
  createTransparentSortKit,
  createOpaqueSortKit,
  createRenderOrderKit
};
export { RENDER_SCENE_KIT_MANIFESTS, renderSceneSubdomainManifest } from "./scene-manifests.js";

export function createRenderSceneDomain(config = {}) {
  return [
    createSceneRenderStateKit(config.sceneRenderState),
    createSceneInstanceKit(config.sceneInstance),
    createSceneLayerKit(config.sceneLayer),
    createSceneSortKit(config.sceneSort),
    createSceneBatchKit(config.sceneBatch),
    createInstanceBatchKit(config.instanceBatch),
    createStaticBatchKit(config.staticBatch),
    createDynamicBatchKit(config.dynamicBatch),
    createTransparentSortKit(config.transparentSort),
    createOpaqueSortKit(config.opaqueSort),
    createRenderOrderKit(config.renderOrder)
  ];
}
