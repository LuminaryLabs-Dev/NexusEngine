import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { skinningBuffer } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "skinning-buffer-kit");

export const createSkinningBufferKit = defineCalculation(manifest, { normalize: skinningBuffer });
