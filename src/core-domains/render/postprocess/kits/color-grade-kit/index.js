import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_POSTPROCESS_KIT_MANIFESTS } from "../../postprocess-manifests.js";
import { colorGrade } from "../../operations.js";

const manifest = RENDER_POSTPROCESS_KIT_MANIFESTS.find(entry => entry.id === "color-grade-kit");
export function createColorGradeKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: colorGrade }, config);
}
