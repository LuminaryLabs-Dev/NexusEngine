import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { instanceGeometry } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "instance-geometry-kit");

export const createInstanceGeometryKit = defineCalculation(manifest, { normalize: instanceGeometry });
