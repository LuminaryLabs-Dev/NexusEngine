import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { portalCulling } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "portal-culling-kit");

export const createPortalCullingKit = defineCalculation(manifest, { evaluate: portalCulling });
