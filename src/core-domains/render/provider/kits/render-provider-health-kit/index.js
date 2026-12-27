import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderHealth } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-health-kit");
export const createRenderProviderHealthKit = defineCalculation(manifest, { evaluate: renderProviderHealth });
