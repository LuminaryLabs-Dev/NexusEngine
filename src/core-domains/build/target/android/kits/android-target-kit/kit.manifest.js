import { defineBuildAtomicKitManifest } from "../../../../manifest-input.js";

export const kitManifest = defineBuildAtomicKitManifest({
  id: "android-target-kit",
  responsibility: "Coordinate Android player selection, native linking and verified APK packaging.",
  domainPath: "n:build:target:android",
  apiName: "androidTarget",
  requires: ["n:build:target", "build:web-module-linker", "build:toolchain-discovery", "build:toolchain-provision", "build:process-execution", "build:kit-ir", "build:execution-ir", "build:ir-validation", "build:rust-lowering"],
  provides: ["n:build:target:android", "build:android-target"],
  module: "./src/core-domains/build/target/android/kits/android-target-kit/index.js",
  exportName: "createAndroidTargetKit",
  publicSubpath: "./domains/build/target/android/android-target",
  proofReferences: ["src/core-domains/build/tests/android-package.mjs","src/core-domains/build/tests/android-toolchain.mjs"]
});

export default kitManifest;
