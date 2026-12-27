import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_LIGHTING_KIT_MANIFESTS } from "../../lighting-manifests.js";
import { lightCluster } from "../../lighting.js";

const manifest = RENDER_LIGHTING_KIT_MANIFESTS.find(entry => entry.id === "light-cluster-kit");

export const createLightClusterKit = defineCalculation(manifest, { evaluate: lightCluster });
