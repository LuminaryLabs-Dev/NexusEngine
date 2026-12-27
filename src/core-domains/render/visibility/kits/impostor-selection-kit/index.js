import { defineCalculation } from "../../../../pure-operation-kit.js";
import { RENDER_VISIBILITY_KIT_MANIFESTS } from "../../visibility-manifests.js";
import { impostorSelection } from "../../visibility.js";

const manifest = RENDER_VISIBILITY_KIT_MANIFESTS.find(entry => entry.id === "impostor-selection-kit");

export const createImpostorSelectionKit = defineCalculation(manifest, { evaluate: impostorSelection });
