import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { meshResource, prepareMeshUpload } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "mesh-resource-kit");

export const createMeshResourceKit = defineCalculation(manifest, { create: meshResource, prepareUpload: prepareMeshUpload });
