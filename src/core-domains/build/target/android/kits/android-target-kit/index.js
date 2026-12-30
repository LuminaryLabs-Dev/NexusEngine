import { createBuildAtomicKit } from "../../../../atomic-kit.js";
import kitManifest from "./kit.manifest.js";
import createAndroidTargetProvider from "./services.js";

export * from "./services.js";
export { kitManifest } from "./kit.manifest.js";

export function createAndroidTargetKit(config = {}) {
  return createBuildAtomicKit(kitManifest, createAndroidTargetProvider, config);
}

export default createAndroidTargetKit;
