import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_GEOMETRY_KIT_MANIFESTS } from "../../geometry-manifests.js";
import { terrainGeometry } from "../../geometry.js";

const manifest = RENDER_GEOMETRY_KIT_MANIFESTS.find(entry => entry.id === "terrain-geometry-kit");

export const createTerrainGeometryKit = defineCalculation(manifest, { build: terrainGeometry });
