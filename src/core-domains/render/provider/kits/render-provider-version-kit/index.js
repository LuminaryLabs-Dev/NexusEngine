import { createPureOperationKit } from "../../../../pure-operation-kit.js";
import { RENDER_PROVIDER_KIT_MANIFESTS } from "../../provider-manifests.js";
import { renderProviderVersion } from "../../operations.js";

const manifest = RENDER_PROVIDER_KIT_MANIFESTS.find(entry => entry.id === "render-provider-version-kit");
export function createRenderProviderVersionKit(config = {}) {
  return createPureOperationKit(manifest, { evaluate: renderProviderVersion }, config);
}
